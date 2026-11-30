import { describe, expect, it } from 'vitest';
import { rotate180Bitmap, rotate180Gray, rotate90Bitmap, rotate90Gray } from './orientation';
import { bitmapFrom, grayFrom } from './testImages';

// 2 wide, 3 tall:
//   1 2
//   3 4
//   5 6
const values = [1, 2, 3, 4, 5, 6];

describe('orientation', () => {
  it('rotates a 2×3 bitmap 90° clockwise into 3×2', () => {
    const rotated = rotate90Bitmap(bitmapFrom(2, 3, values));
    expect(rotated.width).toBe(3);
    expect(rotated.height).toBe(2);
    // 5 3 1
    // 6 4 2
    expect(Array.from(rotated.data)).toEqual([5, 3, 1, 6, 4, 2]);
  });

  it('rotates grey images the same way', () => {
    const rotated = rotate90Gray(grayFrom(2, 3, values));
    expect([rotated.width, rotated.height]).toEqual([3, 2]);
    expect(Array.from(rotated.data)).toEqual([5, 3, 1, 6, 4, 2]);
  });

  it('rotates 180° and twice is the identity', () => {
    const bitmap = bitmapFrom(2, 3, values);
    const once = rotate180Bitmap(bitmap);
    expect(Array.from(once.data)).toEqual([6, 5, 4, 3, 2, 1]);
    expect(rotate180Bitmap(once)).toEqual(bitmap);
    const gray = grayFrom(2, 3, values);
    expect(rotate180Gray(rotate180Gray(gray))).toEqual(gray);
  });

  it('four quarter turns are the identity', () => {
    const bitmap = bitmapFrom(2, 3, values);
    expect(rotate90Bitmap(rotate90Bitmap(rotate90Bitmap(rotate90Bitmap(bitmap))))).toEqual(bitmap);
  });
});
