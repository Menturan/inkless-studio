import { describe, expect, it } from 'vitest';
import { pack1bpp, pack4bpp, unpack1bpp, unpack4bpp } from './pack';
import { bitmapFrom } from './testImages';

describe('pack1bpp', () => {
  it('packs the leftmost dot into the least significant bit', () => {
    // row 0: dots 0, 1 and 15 black; row 1: dots 7 and 8 black
    const row0 = new Array<number>(16).fill(0);
    row0[0] = 1;
    row0[1] = 1;
    row0[15] = 1;
    const row1 = new Array<number>(16).fill(0);
    row1[7] = 1;
    row1[8] = 1;
    const packed = pack1bpp(bitmapFrom(16, 2, [...row0, ...row1]));
    expect(Array.from(packed)).toEqual([0b00000011, 0b10000000, 0b10000000, 0b00000001]);
  });

  it('round-trips through unpack1bpp', () => {
    const values = Array.from({ length: 24 * 3 }, (_, i) => ((i * 7) % 3 === 0 ? 1 : 0));
    const bitmap = bitmapFrom(24, 3, values);
    expect(unpack1bpp(pack1bpp(bitmap), 24, 3)).toEqual(bitmap);
  });

  it('throws a RangeError when the width is not a multiple of 8', () => {
    expect(() => pack1bpp(bitmapFrom(12, 1, new Array<number>(12).fill(0)))).toThrow(RangeError);
    expect(() => unpack1bpp(new Uint8Array(2), 12, 1)).toThrow(/multiple of 8/);
  });
});

describe('pack4bpp', () => {
  it('puts the leftmost dot into the high nibble', () => {
    const levels = bitmapFrom(8, 2, [15, 0, 1, 2, 3, 4, 5, 6, 0, 15, 0, 0, 0, 0, 0, 14]);
    expect(Array.from(pack4bpp(levels))).toEqual([0xf0, 0x12, 0x34, 0x56, 0x0f, 0x00, 0x00, 0x0e]);
  });

  it('round-trips through unpack4bpp', () => {
    const values = Array.from({ length: 16 * 2 }, (_, i) => i % 16);
    const levels = bitmapFrom(16, 2, values);
    expect(unpack4bpp(pack4bpp(levels), 16, 2)).toEqual(levels);
  });

  it('throws a RangeError when the width is not a multiple of 8', () => {
    expect(() => pack4bpp(bitmapFrom(6, 1, new Array<number>(6).fill(0)))).toThrow(RangeError);
  });
});
