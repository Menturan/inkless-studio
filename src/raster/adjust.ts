import type { GrayImage, ImageAdjustments } from './types';

/** Largest contrast used in the curve; the factor `(1 + c) / (1 - c)` would explode at 1. */
const MAX_CONTRAST = 0.99;
/** Unsharp-mask gain at `sharpen = 1`: the difference to the blurred image is added twice. */
const SHARPEN_GAIN = 2;

function clamp255(value: number): number {
  return Math.min(255, Math.max(0, value));
}

/** Brightness, contrast and gamma collapse into one 256-entry lookup table. */
function toneCurve(adjustments: ImageAdjustments): Uint8ClampedArray {
  const contrast = Math.min(MAX_CONTRAST, Math.max(-MAX_CONTRAST, adjustments.contrast));
  const factor = (1 + contrast) / (1 - contrast);
  const exponent = 1 / adjustments.gamma;
  const table = new Uint8ClampedArray(256);
  for (let v = 0; v < 256; v++) {
    let value = clamp255(v + adjustments.brightness * 255);
    value = clamp255((value - 127.5) * factor + 127.5);
    value = 255 * Math.pow(value / 255, exponent);
    table[v] = value;
  }
  return table;
}

/** 3×3 box blur with clamped edges, as two separable passes, in floating point. */
function boxBlur(src: Uint8ClampedArray, width: number, height: number): Float32Array {
  const horizontal = new Float32Array(src.length);
  for (let y = 0; y < height; y++) {
    const row = y * width;
    for (let x = 0; x < width; x++) {
      const left = src[row + Math.max(0, x - 1)] ?? 0;
      const mid = src[row + x] ?? 0;
      const right = src[row + Math.min(width - 1, x + 1)] ?? 0;
      horizontal[row + x] = (left + mid + right) / 3;
    }
  }
  const out = new Float32Array(src.length);
  for (let y = 0; y < height; y++) {
    const up = Math.max(0, y - 1) * width;
    const mid = y * width;
    const down = Math.min(height - 1, y + 1) * width;
    for (let x = 0; x < width; x++) {
      out[mid + x] =
        ((horizontal[up + x] ?? 0) + (horizontal[mid + x] ?? 0) + (horizontal[down + x] ?? 0)) / 3;
    }
  }
  return out;
}

function isToneNeutral(a: ImageAdjustments): boolean {
  return a.brightness === 0 && a.contrast === 0 && a.gamma === 1;
}

/**
 * Applies brightness → contrast → gamma → sharpen → invert. Always returns a new image;
 * neutral values give identical pixels.
 *
 * - brightness: adds `brightness * 255`.
 * - contrast: scales around mid-grey by `(1 + c) / (1 - c)`.
 * - gamma: `out = 255 * (in / 255) ^ (1 / gamma)`, so values above 1 lighten mid-tones.
 * - sharpen: unsharp mask against a 3×3 box blur, `out = in + 2 * sharpen * (in - blur)`.
 */
export function adjust(gray: GrayImage, adjustments: ImageAdjustments): GrayImage {
  const { width, height } = gray;
  let data = new Uint8ClampedArray(gray.data);

  if (!isToneNeutral(adjustments)) {
    const table = toneCurve(adjustments);
    for (let i = 0; i < data.length; i++) data[i] = table[data[i] ?? 0] ?? 0;
  }

  if (adjustments.sharpen !== 0) {
    const blurred = boxBlur(data, width, height);
    const gain = adjustments.sharpen * SHARPEN_GAIN;
    const sharpened = new Uint8ClampedArray(data.length);
    for (let i = 0; i < data.length; i++) {
      const value = data[i] ?? 0;
      sharpened[i] = value + gain * (value - (blurred[i] ?? 0));
    }
    data = sharpened;
  }

  if (adjustments.invert) {
    for (let i = 0; i < data.length; i++) data[i] = 255 - (data[i] ?? 0);
  }
  return { width, height, data };
}
