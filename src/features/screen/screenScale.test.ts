import { describe, expect, it } from 'vitest';
import {
  actualSizeScale,
  cardOutline,
  clampPxPerMm,
  isActualSize,
  MAX_PX_PER_MM,
  MIN_PX_PER_MM,
} from './screenScale';

describe('screenScale', () => {
  it('turns pixels per millimetre into the canvas scale (8 dots per mm)', () => {
    expect(actualSizeScale(4)).toBe(0.5);
  });

  it('counts a zoom within half a percent as actual size', () => {
    expect(isActualSize(0.5, 4)).toBe(true);
    expect(isActualSize(0.502, 4)).toBe(true);
    expect(isActualSize(0.51, 4)).toBe(false);
    expect(isActualSize(0.5, null)).toBe(false);
  });

  it('keeps the value in range and in steps of 0.01', () => {
    expect(clampPxPerMm(3.7812)).toBe(3.78);
    expect(clampPxPerMm(0.5)).toBe(MIN_PX_PER_MM);
    expect(clampPxPerMm(40)).toBe(MAX_PX_PER_MM);
  });

  it('lays the card lengthways when it fits and upright when it does not', () => {
    expect(cardOutline(4, 400)).toEqual({ widthMm: 85.6, width: 342.4, height: 215.92 });
    const upright = cardOutline(6, 340);
    expect(upright.widthMm).toBe(53.98);
    expect(upright.width).toBeCloseTo(323.88);
    expect(upright.height).toBeCloseTo(513.6);
  });
});
