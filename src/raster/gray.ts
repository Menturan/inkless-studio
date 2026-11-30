import type { GrayImage, RgbaImage } from './types';

/** Rec. 601 luma weights (the same weights canvas-based tools and most image libraries use). */
const WEIGHT_R = 0.299;
const WEIGHT_G = 0.587;
const WEIGHT_B = 0.114;

/** Luminance of one opaque RGB pixel, 0 … 255 (not rounded). */
export function luma(r: number, g: number, b: number): number {
  return WEIGHT_R * r + WEIGHT_G * g + WEIGHT_B * b;
}

/**
 * Luminance (Rec. 601) of RGBA pixels, composited over white paper using the alpha channel:
 * a fully transparent pixel is 255, a half-transparent black pixel is 127.
 */
export function toGray(rgba: RgbaImage): GrayImage {
  const { width, height, data } = rgba;
  const out = new Uint8ClampedArray(width * height);
  for (let i = 0, p = 0; p < out.length; i += 4, p++) {
    const alpha = (data[i + 3] ?? 0) / 255;
    const value = luma(data[i] ?? 0, data[i + 1] ?? 0, data[i + 2] ?? 0);
    out[p] = value * alpha + 255 * (1 - alpha);
  }
  return { width, height, data: out };
}
