import { describe, expect, it } from 'vitest';
import { adjust } from './adjust';
import { grayFrom, horizontalGradient } from './testImages';
import { NEUTRAL_ADJUSTMENTS } from './types';

const one = (value: number) => grayFrom(1, 1, [value]);
const value = (adjustments: Partial<typeof NEUTRAL_ADJUSTMENTS>, input: number): number =>
  adjust(one(input), { ...NEUTRAL_ADJUSTMENTS, ...adjustments }).data[0] ?? -1;

describe('adjust', () => {
  it('returns identical pixels (in a new buffer) for neutral values', () => {
    const gray = horizontalGradient(16, 4);
    const result = adjust(gray, NEUTRAL_ADJUSTMENTS);
    expect(result.data).toEqual(gray.data);
    expect(result.data).not.toBe(gray.data);
  });

  it('shifts brightness by brightness * 255 and clamps', () => {
    expect(value({ brightness: 0.2 }, 100)).toBe(151);
    expect(value({ brightness: -0.2 }, 100)).toBe(49);
    expect(value({ brightness: 1 }, 100)).toBe(255);
  });

  it('scales contrast around mid-grey', () => {
    // factor (1 + 0.5) / (1 - 0.5) = 3: 150 -> (150 - 127.5) * 3 + 127.5 = 195
    expect(value({ contrast: 0.5 }, 150)).toBe(195);
    // factor 1/3: 150 -> 135
    expect(value({ contrast: -0.5 }, 150)).toBe(135);
    expect(value({ contrast: 0.5 }, 127)).toBe(126);
  });

  it('lightens mid-tones for gamma above 1 and darkens below 1', () => {
    expect(value({ gamma: 2 }, 64)).toBe(128);
    expect(value({ gamma: 0.5 }, 128)).toBe(64);
    expect(value({ gamma: 2 }, 0)).toBe(0);
    expect(value({ gamma: 2 }, 255)).toBe(255);
  });

  it('inverts', () => {
    expect(value({ invert: true }, 40)).toBe(215);
  });

  it('applies the stages in the documented order (brightness before contrast, invert last)', () => {
    // brightness +0.2: 100 -> 151; contrast 0.5: (151 - 127.5) * 3 + 127.5 = 198; invert -> 57
    expect(value({ brightness: 0.2, contrast: 0.5, invert: true }, 100)).toBe(57);
  });

  it('sharpen increases contrast across a step edge and keeps flat areas', () => {
    const width = 8;
    const step = grayFrom(
      width,
      3,
      Array.from({ length: width * 3 }, (_, i) => (i % width < 4 ? 100 : 160)),
    );
    const sharp = adjust(step, { ...NEUTRAL_ADJUSTMENTS, sharpen: 1 });
    const row = (x: number): number => sharp.data[width + x] ?? 0;
    expect(row(3)).toBeLessThan(100);
    expect(row(4)).toBeGreaterThan(160);
    expect(row(0)).toBe(100);
    expect(row(7)).toBe(160);
  });
});
