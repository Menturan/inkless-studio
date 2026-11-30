import type { Bitmap, GrayImage, RgbaImage } from './types';

/** Builders for hand-made test pixels (no canvas needed). */

export function grayFrom(width: number, height: number, values: number[]): GrayImage {
  return { width, height, data: new Uint8ClampedArray(values) };
}

export function solidGray(width: number, height: number, value: number): GrayImage {
  return { width, height, data: new Uint8ClampedArray(width * height).fill(value) };
}

/** Grey increasing from 0 on the left to 255 on the right, identical on every row. */
export function horizontalGradient(width: number, height: number): GrayImage {
  const data = new Uint8ClampedArray(width * height);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) data[y * width + x] = Math.round((x / (width - 1)) * 255);
  }
  return { width, height, data };
}

export type Rgba = readonly [number, number, number, number];

export function rgbaFrom(width: number, height: number, pixels: readonly Rgba[]): RgbaImage {
  const data = new Uint8ClampedArray(width * height * 4);
  pixels.forEach((pixel, p) => {
    data.set(pixel, p * 4);
  });
  return { width, height, data };
}

export function solidRgba(width: number, height: number, pixel: Rgba): RgbaImage {
  return rgbaFrom(
    width,
    height,
    Array.from({ length: width * height }, () => pixel),
  );
}

export function bitmapFrom(width: number, height: number, values: number[]): Bitmap {
  return { width, height, data: new Uint8Array(values) };
}

/** Rows of '0'/'1' characters, for readable expectations. */
export function bitmapRows(bitmap: Bitmap): string[] {
  const rows: string[] = [];
  for (let y = 0; y < bitmap.height; y++) {
    rows.push(Array.from(bitmap.data.slice(y * bitmap.width, (y + 1) * bitmap.width)).join(''));
  }
  return rows;
}
