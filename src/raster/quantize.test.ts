import { describe, expect, it } from 'vitest';
import { quantize } from './quantize';
import { grayFrom } from './testImages';

describe('quantize', () => {
  it('maps white to 0, black to 15 and rounds to the nearest of 16 levels', () => {
    const levels = quantize(grayFrom(5, 1, [255, 0, 128, 17, 238]));
    expect(Array.from(levels.data)).toEqual([0, 15, 7, 14, 1]);
  });
});
