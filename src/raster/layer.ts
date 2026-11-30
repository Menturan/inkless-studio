import { adjust } from './adjust';
import { dither } from './dither';
import { toGray } from './gray';
import { quantize, type LevelImage } from './quantize';
import type { Bitmap, ImageTreatment, RgbaImage } from './types';

/** Clears `dots` wherever the source pixel is fully transparent (no stray dither dots there). */
function clearTransparent(dots: Uint8Array, rgba: RgbaImage): void {
  for (let p = 0; p < dots.length; p++) {
    if (rgba.data[p * 4 + 3] === 0) dots[p] = 0;
  }
}

/** One image element as dots: gray → adjust → dither. 1 = black. */
export function imageLayerDots(rgba: RgbaImage, treatment: ImageTreatment): Bitmap {
  const gray = adjust(toGray(rgba), treatment.adjustments);
  const bitmap = dither(gray, treatment.dither, treatment.threshold);
  clearTransparent(bitmap.data, rgba);
  return bitmap;
}

/** One image element as 16 grey levels (4bpp, no dithering): gray → adjust → quantize. */
export function imageLayerLevels(rgba: RgbaImage, treatment: ImageTreatment): LevelImage {
  const levels = quantize(adjust(toGray(rgba), treatment.adjustments));
  clearTransparent(levels.data, rgba);
  return levels;
}
