import { describe, expect, it } from 'vitest';
import {
  clampLengthDots,
  draggedLengthDots,
  MAX_LENGTH_DOTS,
  MIN_LENGTH_DOTS,
  steppedLengthDots,
} from './pageLength';

describe('clampLengthDots', () => {
  it('keeps the length within the allowed range', () => {
    expect(clampLengthDots(2)).toBe(MIN_LENGTH_DOTS);
    expect(clampLengthDots(100_000)).toBe(MAX_LENGTH_DOTS);
    expect(clampLengthDots(480.4)).toBe(480);
  });

  it('never goes below the floor', () => {
    expect(clampLengthDots(200, 333.2)).toBe(334);
    expect(clampLengthDots(500, 333.2)).toBe(500);
  });
});

describe('draggedLengthDots', () => {
  it('turns screen pixels into whole millimetres at the current zoom', () => {
    // 720 dots = 90 mm; 40 px at 0.5 px per dot = 80 dots = 10 mm.
    expect(draggedLengthDots(720, 40, 0.5, 0)).toBe(800);
    expect(draggedLengthDots(720, -40, 0.5, 0)).toBe(640);
    // 1 px = 2 dots rounds back to 90 mm; 3 px = 6 dots rounds up to 91 mm.
    expect(draggedLengthDots(720, 1, 0.5, 0)).toBe(720);
    expect(draggedLengthDots(720, 3, 0.5, 0)).toBe(728);
    expect(draggedLengthDots(724, 0, 1, 0)).toBe(728);
  });

  it('stops at the content end and the allowed range', () => {
    expect(draggedLengthDots(720, -1000, 0.5, 333)).toBe(333);
    expect(draggedLengthDots(720, -1000, 0.5, 0)).toBe(MIN_LENGTH_DOTS);
    expect(draggedLengthDots(720, 1_000_000, 0.5, 0)).toBe(MAX_LENGTH_DOTS);
  });
});

describe('steppedLengthDots', () => {
  it('steps whole millimetres from the nearest millimetre', () => {
    expect(steppedLengthDots(720, 1, 0)).toBe(728);
    expect(steppedLengthDots(723, -10, 0)).toBe(640);
    expect(steppedLengthDots(400, -10, 333)).toBe(333);
  });
});
