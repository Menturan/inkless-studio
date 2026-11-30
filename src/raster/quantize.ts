import type { Bitmap, GrayImage } from './types';

/** Highest grey level of the 4bpp mode: 15 = black, 0 = white. */
export const MAX_LEVEL = 15;

/** Grey levels 0 … 15, one byte per dot (15 = black). Same shape as a `Bitmap`. */
export type LevelImage = Bitmap;

/** Maps grey 255 … 0 to level 0 … 15 (rounded to the nearest level). */
export function quantize(gray: GrayImage): LevelImage {
  const out = new Uint8Array(gray.data.length);
  for (let i = 0; i < out.length; i++) {
    out[i] = Math.round(((255 - (gray.data[i] ?? 0)) * MAX_LEVEL) / 255);
  }
  return { width: gray.width, height: gray.height, data: out };
}
