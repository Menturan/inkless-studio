import { describe, expect, it } from 'vitest';
import { dither } from './dither';
import { GRADIENT_SNAPSHOTS } from './gradientSnapshots';
import { bitmapRows, horizontalGradient, solidGray } from './testImages';
import { DITHER_ALGORITHMS } from './types';

describe.each(DITHER_ALGORITHMS)('dither %s', (algorithm) => {
  it('is all black for solid 0 and all white for solid 255', () => {
    const black = dither(solidGray(16, 16, 0), algorithm, 128);
    const white = dither(solidGray(16, 16, 255), algorithm, 128);
    expect(black.data.every((dot) => dot === 1)).toBe(true);
    expect(white.data.every((dot) => dot === 0)).toBe(true);
    expect(black.width).toBe(16);
    expect(black.height).toBe(16);
  });

  it('is binary and its mean blackness tracks the input mean', () => {
    for (const grey of [64, 128, 192]) {
      const bitmap = dither(solidGray(32, 32, grey), algorithm, 128);
      expect(bitmap.data.every((dot) => dot === 0 || dot === 1)).toBe(true);
      if (algorithm === 'threshold') continue; // a flat field is all-or-nothing by design
      const mean = bitmap.data.reduce((sum, dot) => sum + dot, 0) / bitmap.data.length;
      expect(mean).toBeGreaterThan(1 - grey / 255 - 0.1);
      expect(mean).toBeLessThan(1 - grey / 255 + 0.1);
    }
  });

  it('matches the stored snapshot of a 16×16 gradient', () => {
    const bitmap = dither(horizontalGradient(16, 16), algorithm, 128);
    expect(bitmapRows(bitmap)).toEqual(GRADIENT_SNAPSHOTS[algorithm]);
    const mean = bitmap.data.reduce((sum, dot) => sum + dot, 0) / bitmap.data.length;
    expect(mean).toBeGreaterThan(0.42);
    expect(mean).toBeLessThan(0.58);
  });
});

describe('dither thresholds', () => {
  it('threshold: value below the threshold is black', () => {
    const gray = horizontalGradient(16, 1);
    const at = (threshold: number) =>
      dither(gray, 'threshold', threshold).data.reduce((sum, dot) => sum + dot, 0);
    expect(at(0)).toBe(0);
    expect(at(256)).toBe(16);
    expect(at(128)).toBe(8);
    expect(at(1)).toBe(1);
  });

  it('halftone: a higher threshold darkens, a lower one lightens', () => {
    const gray = solidGray(24, 24, 128);
    const count = (threshold: number) =>
      dither(gray, 'halftone', threshold).data.reduce((sum, dot) => sum + dot, 0);
    expect(count(200)).toBeGreaterThan(count(128));
    expect(count(60)).toBeLessThan(count(128));
  });
});
