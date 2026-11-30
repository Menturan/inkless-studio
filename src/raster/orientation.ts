import type { Bitmap, GrayImage } from './types';

interface Plane<D extends Uint8Array | Uint8ClampedArray> {
  width: number;
  height: number;
  data: D;
}

function rotate90<D extends Uint8Array | Uint8ClampedArray>(
  src: Plane<D>,
  allocate: (length: number) => D,
): Plane<D> {
  const { width, height } = src;
  // Clockwise: the source's left column becomes the top row, read bottom to top.
  const out = allocate(src.data.length);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      out[x * height + (height - 1 - y)] = src.data[y * width + x] ?? 0;
    }
  }
  return { width: height, height: width, data: out };
}

function rotate180<D extends Uint8Array | Uint8ClampedArray>(
  src: Plane<D>,
  allocate: (length: number) => D,
): Plane<D> {
  const length = src.data.length;
  const out = allocate(length);
  for (let i = 0; i < length; i++) out[length - 1 - i] = src.data[i] ?? 0;
  return { width: src.width, height: src.height, data: out };
}

const bytes = (length: number): Uint8Array => new Uint8Array(length);
const clamped = (length: number): Uint8ClampedArray => new Uint8ClampedArray(length);

/** Rotates dots (or grey levels) 90° clockwise; the result is `height × width`. */
export function rotate90Bitmap(bitmap: Bitmap): Bitmap {
  return rotate90(bitmap, bytes);
}

/** Rotates dots (or grey levels) by 180°. */
export function rotate180Bitmap(bitmap: Bitmap): Bitmap {
  return rotate180(bitmap, bytes);
}

/** Rotates a grey image 90° clockwise; the result is `height × width`. */
export function rotate90Gray(gray: GrayImage): GrayImage {
  return rotate90(gray, clamped);
}

/** Rotates a grey image by 180°. */
export function rotate180Gray(gray: GrayImage): GrayImage {
  return rotate180(gray, clamped);
}
