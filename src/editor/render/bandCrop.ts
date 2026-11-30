/**
 * Pure pixel functions for labels: the printer prints a 48 mm band, a label may be wider or
 * narrower, and the label shape (round, rounded corners) limits where ink may land.
 */
import { extractPrintableBand } from '../../media/geometry';
import type { LabelShape, PrintableBand } from '../../media/types';
import type { RgbaImage } from '../../raster/types';

/**
 * The columns of a label-wide image that fall inside the printable band, as a band-wide image.
 * Columns the label does not cover (a label narrower than the band) stay transparent.
 */
export function cropToBand(image: RgbaImage, band: PrintableBand): RgbaImage {
  const crop = extractPrintableBand(image.width, band);
  const data = new Uint8ClampedArray(band.widthDots * image.height * 4);
  if (crop.width > 0) {
    for (let y = 0; y < image.height; y += 1) {
      const from = (y * image.width + crop.sourceX) * 4;
      const to = (y * band.widthDots + crop.destX) * 4;
      data.set(image.data.subarray(from, from + crop.width * 4), to);
    }
  }
  return { width: band.widthDots, height: image.height, data };
}

/** Whether the centre of pixel (x, y) is inside the label shape. */
function insideLabel(
  x: number,
  y: number,
  width: number,
  height: number,
  shape: LabelShape,
  radius: number,
): boolean {
  const px = x + 0.5;
  const py = y + 0.5;
  if (shape === 'circle') {
    const nx = (px - width / 2) / (width / 2);
    const ny = (py - height / 2) / (height / 2);
    return nx * nx + ny * ny <= 1;
  }
  if (shape === 'rect' || radius <= 0) return true;
  const r = Math.min(radius, width / 2, height / 2);
  const cx = px < r ? r : px > width - r ? width - r : px;
  const cy = py < r ? r : py > height - r ? height - r : py;
  return (px - cx) ** 2 + (py - cy) ** 2 <= r * r;
}

/**
 * The label shape as an image the size of the label: opaque inside, transparent outside (the
 * raster pipeline's mask convention).
 */
export function labelShapeMask(
  width: number,
  height: number,
  shape: LabelShape,
  cornerRadiusDots: number,
): RgbaImage {
  const data = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      if (insideLabel(x, y, width, height, shape, cornerRadiusDots)) {
        data[(y * width + x) * 4 + 3] = 255;
      }
    }
  }
  return { width, height, data };
}

/**
 * A copy of an opaque preview in which every pixel outside the mask (alpha 0) is transparent,
 * so a round label does not show a white square around it.
 */
export function clearOutsideMask(image: RgbaImage, mask: RgbaImage): RgbaImage {
  const data = new Uint8ClampedArray(image.data);
  for (let index = 0; index < image.width * image.height; index += 1) {
    if (mask.data[index * 4 + 3] === 0) data[index * 4 + 3] = 0;
  }
  return { width: image.width, height: image.height, data };
}
