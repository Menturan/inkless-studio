import { distance, image, utils } from 'image-q';
import type { Bitmap, DitherAlgorithm, GrayImage } from './types';

/**
 * Turns grey into dots. Convention: in the result 1 = black, 0 = paper.
 *
 * - `threshold`: value < threshold → black.
 * - Error diffusion (`floyd-steinberg`, `atkinson`, `stucki`, `jarvis`, `sierra`): image-q with a
 *   black/white palette, serpentine scan. `threshold` is not used.
 * - `bayer4`, `bayer8`: ordered dithering; `threshold` is not used.
 * - `halftone`: clustered-dot screen, see `halftone`.
 */
export function dither(gray: GrayImage, algorithm: DitherAlgorithm, threshold: number): Bitmap {
  switch (algorithm) {
    case 'threshold':
      return thresholdDots(gray, threshold);
    case 'floyd-steinberg':
      return diffuse(gray, image.ErrorDiffusionArrayKernel.FloydSteinberg);
    case 'atkinson':
      return diffuse(gray, image.ErrorDiffusionArrayKernel.Atkinson);
    case 'stucki':
      return diffuse(gray, image.ErrorDiffusionArrayKernel.Stucki);
    case 'jarvis':
      return diffuse(gray, image.ErrorDiffusionArrayKernel.Jarvis);
    case 'sierra':
      return diffuse(gray, image.ErrorDiffusionArrayKernel.Sierra);
    case 'bayer4':
      return ordered(gray, BAYER4, 4);
    case 'bayer8':
      return ordered(gray, BAYER8, 8);
    case 'halftone':
      return halftone(gray, threshold);
  }
}

function thresholdDots(gray: GrayImage, threshold: number): Bitmap {
  const out = new Uint8Array(gray.data.length);
  for (let i = 0; i < out.length; i++) out[i] = (gray.data[i] ?? 0) < threshold ? 1 : 0;
  return { width: gray.width, height: gray.height, data: out };
}

function diffuse(gray: GrayImage, kernel: image.ErrorDiffusionArrayKernel): Bitmap {
  const { width, height } = gray;
  const pixelCount = width * height;
  const rgba = new Uint8Array(pixelCount * 4);
  for (let p = 0, i = 0; p < pixelCount; p++, i += 4) {
    const value = gray.data[p] ?? 0;
    rgba[i] = value;
    rgba[i + 1] = value;
    rgba[i + 2] = value;
    rgba[i + 3] = 255;
  }

  const palette = new utils.Palette();
  palette.add(utils.Point.createByRGBA(0, 0, 0, 255));
  palette.add(utils.Point.createByRGBA(255, 255, 255, 255));

  const quantizer = new image.ErrorDiffusionArray(
    new distance.EuclideanBT709NoAlpha(),
    kernel,
    true, // serpentine
    0, // always dither
    // image-q's default measures the error against the *uncorrected* pixel, which loses the
    // accumulated error and gives plain thresholding; "like GIMP" is real error diffusion.
    true,
  );
  const result = quantizer
    .quantizeSync(utils.PointContainer.fromUint8Array(rgba, width, height), palette)
    .toUint8Array();

  const out = new Uint8Array(pixelCount);
  for (let p = 0; p < pixelCount; p++) out[p] = (result[p * 4] ?? 0) < 128 ? 1 : 0;
  return { width, height, data: out };
}

/** Bayer index matrices (values 0 … n² - 1). */
const BAYER4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const QUADRANT_OFFSET = [0, 2, 3, 1];
const BAYER8 = buildBayer8();

function buildBayer8(): number[] {
  const out: number[] = [];
  for (let y = 0; y < 8; y++) {
    for (let x = 0; x < 8; x++) {
      const small = BAYER4[(y % 4) * 4 + (x % 4)] ?? 0;
      const quadrant = (y >= 4 ? 2 : 0) + (x >= 4 ? 1 : 0);
      out.push(small * 4 + (QUADRANT_OFFSET[quadrant] ?? 0));
    }
  }
  return out;
}

function ordered(gray: GrayImage, matrix: number[], size: number): Bitmap {
  const { width, height } = gray;
  const cells = size * size;
  // Per-cell cut-off in grey units, strictly inside (0, 255) so 0 is always black and 255 white.
  const cutoff = matrix.map((rank) => ((rank + 0.5) / cells) * 255);
  const out = new Uint8Array(width * height);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const limit = cutoff[(y % size) * size + (x % size)] ?? 0;
      out[y * width + x] = (gray.data[y * width + x] ?? 0) < limit ? 1 : 0;
    }
  }
  return { width, height, data: out };
}

/** Screen pitch in dots, measured along the rotated (45°) screen axes. */
const HALFTONE_CELL = 6;

/**
 * Clustered-dot screen at 45°. The spot function `(cos u + cos v) / 2` (u, v = rotated
 * coordinates, period `HALFTONE_CELL` dots) ranks every pixel from dot centre (blackens first) to
 * cell corner (blackens last); a pixel is black when its darkness plus a bias exceeds its rank.
 * `threshold` 128 is neutral; lower values lighten, higher values darken. Ranks stay strictly
 * inside (0, 1), so solid black is all black and solid white all white at the neutral threshold.
 */
function halftone(gray: GrayImage, threshold: number): Bitmap {
  const { width, height } = gray;
  const bias = (threshold - 128) / 255;
  const k = (2 * Math.PI) / (HALFTONE_CELL * Math.SQRT2);
  // u depends on x + y and v on x - y, so each is a 1-D table.
  const span = width + height;
  const cosU = new Float32Array(span);
  const cosV = new Float32Array(span);
  for (let i = 0; i < span; i++) {
    cosU[i] = Math.cos(k * i);
    cosV[i] = Math.cos(k * (i - height));
  }
  const out = new Uint8Array(width * height);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const spot = ((cosU[x + y] ?? 0) + (cosV[x - y + height] ?? 0)) / 2;
      const rank = 0.002 + 0.996 * ((1 - spot) / 2);
      const darkness = 1 - (gray.data[y * width + x] ?? 0) / 255;
      out[y * width + x] = darkness + bias > rank ? 1 : 0;
    }
  }
  return { width, height, data: out };
}
