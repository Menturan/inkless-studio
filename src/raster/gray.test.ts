import { describe, expect, it } from 'vitest';
import { toGray } from './gray';
import { rgbaFrom } from './testImages';

describe('toGray', () => {
  it('uses Rec. 601 luma over white', () => {
    const gray = toGray(
      rgbaFrom(5, 1, [
        [0, 0, 0, 255],
        [255, 255, 255, 255],
        [255, 0, 0, 255],
        [0, 0, 0, 128],
        [12, 34, 56, 0],
      ]),
    );
    expect(Array.from(gray.data)).toEqual([0, 255, 76, 127, 255]);
    expect(gray.width).toBe(5);
    expect(gray.height).toBe(1);
  });
});
