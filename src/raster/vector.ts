import { luma } from './gray';
import type { RgbaImage } from './types';

/** What a vector-layer pixel does to the dots below it. */
export const INK_NONE = 0;
export const INK_BLACK = 1;
export const INK_WHITE = 2;

/**
 * Classifies every pixel of the vector layer (text, QR codes, shapes) at 50 %:
 * - `INK_BLACK`: the pixel composited over white is darker than 128 (so alpha 0.6 black is ink,
 *   alpha 0.4 black is not, and dark colours such as red text count as black).
 * - `INK_WHITE`: the pixel is at least 50 % opaque and its colour is light (luma >= 128). White
 *   ink knocks out the dots beneath it, which makes white text on a black image work. A light
 *   anti-aliased edge below 50 % alpha leaves the dots alone.
 * - `INK_NONE`: everything else.
 */
export function classifyVectorInk(rgba: RgbaImage): Uint8Array {
  const out = new Uint8Array(rgba.width * rgba.height);
  for (let p = 0; p < out.length; p++) {
    const i = p * 4;
    const alpha = rgba.data[i + 3] ?? 0;
    const colour = luma(rgba.data[i] ?? 0, rgba.data[i + 1] ?? 0, rgba.data[i + 2] ?? 0);
    const composited = (colour * alpha) / 255 + 255 * (1 - alpha / 255);
    if (composited < 128) out[p] = INK_BLACK;
    else if (alpha >= 128 && colour >= 128) out[p] = INK_WHITE;
  }
  return out;
}
