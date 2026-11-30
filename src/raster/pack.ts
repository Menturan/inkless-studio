import type { Bitmap } from './types';
import type { LevelImage } from './quantize';

function assertWidth(width: number): void {
  if (!Number.isInteger(width) || width <= 0 || width % 8 !== 0) {
    throw new RangeError(
      `Raster width must be a positive multiple of 8 dots, got ${String(width)}`,
    );
  }
}

/**
 * Packs dots into `width / 8` bytes per row, top row first. The leftmost dot is the least
 * significant bit of each byte; 1 = black.
 */
export function pack1bpp(bitmap: Bitmap): Uint8Array {
  const { width, height, data } = bitmap;
  assertWidth(width);
  const rowBytes = width / 8;
  const out = new Uint8Array(rowBytes * height);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if ((data[y * width + x] ?? 0) !== 0) {
        const index = y * rowBytes + (x >> 3);
        out[index] = (out[index] ?? 0) | (1 << (x & 7));
      }
    }
  }
  return out;
}

/**
 * Packs grey levels into `width / 2` bytes per row, top row first. The leftmost dot is the high
 * nibble; 15 = black.
 */
export function pack4bpp(levels: LevelImage): Uint8Array {
  const { width, height, data } = levels;
  assertWidth(width);
  const rowBytes = width / 2;
  const out = new Uint8Array(rowBytes * height);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const level = (data[y * width + x] ?? 0) & 0x0f;
      const index = y * rowBytes + (x >> 1);
      out[index] = (out[index] ?? 0) | (x & 1 ? level : level << 4);
    }
  }
  return out;
}

/** Inverse of `pack1bpp`. */
export function unpack1bpp(packed: Uint8Array, width: number, height: number): Bitmap {
  assertWidth(width);
  const rowBytes = width / 8;
  const data = new Uint8Array(width * height);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      data[y * width + x] = ((packed[y * rowBytes + (x >> 3)] ?? 0) >> (x & 7)) & 1;
    }
  }
  return { width, height, data };
}

/** Inverse of `pack4bpp`. */
export function unpack4bpp(packed: Uint8Array, width: number, height: number): LevelImage {
  assertWidth(width);
  const rowBytes = width / 2;
  const data = new Uint8Array(width * height);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const byte = packed[y * rowBytes + (x >> 1)] ?? 0;
      data[y * width + x] = x & 1 ? byte & 0x0f : byte >> 4;
    }
  }
  return { width, height, data };
}
