import { describe, expect, it } from 'vitest';
import type { Raster } from '../raster/types';
import {
  composeCopies,
  dotsToMm,
  extractPrintableBand,
  formatForProfile,
  labelSizeDots,
  layoutCopies,
  mmToDots,
  paperEdgeDots,
  pageSizeDots,
  printableBand,
} from './geometry';
import { BUILT_IN_MEDIA_PROFILES } from './presets';
import { NEUTRAL_CALIBRATION, type Calibration } from './types';

const calibrate = (change: Partial<Calibration>): Calibration => ({
  ...NEUTRAL_CALIBRATION,
  ...change,
});

function profileById(id: string) {
  const profile = BUILT_IN_MEDIA_PROFILES.find((candidate) => candidate.id === id);
  if (!profile) throw new Error(`Unknown profile ${id}`);
  return profile;
}

describe('mm and dots', () => {
  it('converts with rounding to the nearest dot', () => {
    expect(mmToDots(57)).toBe(456);
    expect(mmToDots(0.4)).toBe(3);
    expect(mmToDots(0.0625)).toBe(1);
    expect(mmToDots(10, 12)).toBe(120);
    expect(dotsToMm(384)).toBe(48);
    expect(dotsToMm(100, 10)).toBe(10);
  });

  it('sizes a label', () => {
    expect(labelSizeDots(profileById('sticker-57x25'))).toEqual({ width: 456, height: 200 });
    expect(labelSizeDots({ widthMm: 40, heightMm: 30 })).toEqual({ width: 320, height: 240 });
  });
});

describe('printableBand', () => {
  it('centres the band on a 57 mm label', () => {
    expect(printableBand(57, NEUTRAL_CALIBRATION)).toEqual({ leftDots: 36, widthDots: 384 });
  });

  it('moves right with a positive side offset and left with a negative one', () => {
    expect(printableBand(57, calibrate({ sideOffsetMm: 1 })).leftDots).toBe(44);
    expect(printableBand(57, calibrate({ sideOffsetMm: -1.5 })).leftDots).toBe(24);
  });

  it('goes negative on a label narrower than the band', () => {
    expect(printableBand(40, NEUTRAL_CALIBRATION).leftDots).toBe(-32);
  });

  it('takes the dot geometry as parameters', () => {
    expect(printableBand(10, NEUTRAL_CALIBRATION, 10, 80)).toEqual({ leftDots: 10, widthDots: 80 });
  });
});

describe('extractPrintableBand', () => {
  it('reads from the label offset on a wide label', () => {
    expect(extractPrintableBand(456, { leftDots: 36, widthDots: 384 })).toEqual({
      sourceX: 36,
      destX: 0,
      width: 384,
    });
  });

  it('pads on a narrow label', () => {
    expect(extractPrintableBand(320, { leftDots: -32, widthDots: 384 })).toEqual({
      sourceX: 0,
      destX: 32,
      width: 320,
    });
  });

  it('clips when a side offset pushes the band past the label edge', () => {
    expect(extractPrintableBand(456, { leftDots: 100, widthDots: 384 })).toEqual({
      sourceX: 100,
      destX: 0,
      width: 356,
    });
    expect(extractPrintableBand(100, { leftDots: 200, widthDots: 384 }).width).toBe(0);
  });
});

describe('layoutCopies', () => {
  const sticker = profileById('sticker-57x25');

  it('stacks copies at height + gap', () => {
    expect(layoutCopies(200, sticker, NEUTRAL_CALIBRATION, 3)).toEqual({
      leadingBlankDots: 0,
      retractDots: 0,
      copyStartsDots: [0, 224, 448],
      totalDots: 672,
    });
  });

  it('rounds per copy so a fractional pitch does not drift', () => {
    // Pitch 224.4 dots: ten copies start at round(10 * 224.4), not 10 * round(224.4).
    const layout = layoutCopies(200, sticker, calibrate({ pitchAdjustMm: 0.05 }), 11);
    expect(layout.copyStartsDots[10]).toBe(2244);
    expect(layout.copyStartsDots[1]).toBe(224);
    expect(layout.totalDots).toBe(Math.round(11 * 224.4));
  });

  it('adds blank rows for a positive start offset', () => {
    const layout = layoutCopies(200, sticker, calibrate({ startOffsetMm: 2 }), 2);
    expect(layout.leadingBlankDots).toBe(16);
    expect(layout.retractDots).toBe(0);
    expect(layout.totalDots).toBe(16 + 448);
  });

  it('retracts for a negative start offset', () => {
    const layout = layoutCopies(200, sticker, calibrate({ startOffsetMm: -3 }), 2);
    expect(layout.leadingBlankDots).toBe(0);
    expect(layout.retractDots).toBe(24);
    expect(layout.totalDots).toBe(448);
  });
});

describe('composeCopies', () => {
  it('stacks 1bpp copies at their starts with blank rows between', () => {
    const page: Raster = { mode: '1bpp', width: 16, height: 2, data: Uint8Array.of(1, 2, 3, 4) };
    const layout = layoutCopies(2, { gapMm: 0.25 }, calibrate({ startOffsetMm: 0.125 }), 2);
    expect(layout.copyStartsDots).toEqual([0, 4]);
    expect(layout.leadingBlankDots).toBe(1);
    const composed = composeCopies(page, layout);
    expect(composed.height).toBe(layout.totalDots);
    expect(composed.height).toBe(9);
    expect([...composed.data]).toEqual([
      0,
      0, // leading blank row
      1,
      2,
      3,
      4, // copy 1
      0,
      0,
      0,
      0, // gap
      1,
      2,
      3,
      4, // copy 2
      0,
      0,
      0,
      0, // trailing gap
    ]);
  });

  it('keeps the mode and works for 4bpp', () => {
    const page: Raster = { mode: '4bpp', width: 4, height: 1, data: Uint8Array.of(0xf0, 0x0f) };
    const composed = composeCopies(page, {
      leadingBlankDots: 0,
      retractDots: 0,
      copyStartsDots: [0, 2],
      totalDots: 3,
    });
    expect(composed.mode).toBe('4bpp');
    expect([...composed.data]).toEqual([0xf0, 0x0f, 0, 0, 0xf0, 0x0f]);
  });
});

describe('formats', () => {
  it('snapshots a profile as a label format', () => {
    expect(formatForProfile(profileById('sticker-57x25'))).toEqual({
      kind: 'label',
      mediaProfileId: 'sticker-57x25',
      widthMm: 57,
      heightMm: 25,
      shape: 'rounded',
      cornerRadiusMm: 2,
    });
  });

  it('sizes the page for each format', () => {
    expect(pageSizeDots({ kind: 'strip', lengthDots: 500 })).toEqual({ width: 384, height: 500 });
    expect(pageSizeDots({ kind: 'banner', lengthDots: 900 })).toEqual({ width: 900, height: 384 });
    expect(pageSizeDots(formatForProfile(profileById('sticker-round-40')))).toEqual({
      width: 320,
      height: 320,
    });
    expect(pageSizeDots({ kind: 'strip', lengthDots: 10 }, 96, 4)).toEqual({
      width: 96,
      height: 10,
    });
  });
});

describe('paperEdgeDots', () => {
  it('is half of the paper beyond the printable width', () => {
    expect(paperEdgeDots(57)).toBe(36);
    expect(paperEdgeDots(56)).toBe(32);
  });
  it('is 0 for paper as wide as or narrower than the print area', () => {
    expect(paperEdgeDots(48)).toBe(0);
    expect(paperEdgeDots(40)).toBe(0);
  });
});
