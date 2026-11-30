import { describe, expect, it } from 'vitest';
import { formatSize, formatSummary } from './formatSummary';

describe('formatSummary', () => {
  it('describes a strip and a banner as width × length', () => {
    expect(formatSummary({ kind: 'strip', lengthDots: 480 }, [])).toBe('Strip 48 × 60 mm');
    expect(formatSummary({ kind: 'banner', lengthDots: 960 }, [])).toBe('Banner 120 × 48 mm');
  });
});

describe('formatSize', () => {
  it('gives the length of a strip or banner', () => {
    expect(formatSize({ kind: 'strip', lengthDots: 484 })).toBe('60.5 mm');
    expect(formatSize({ kind: 'banner', lengthDots: 960 })).toBe('120 mm');
  });

  it('gives the size of a label', () => {
    expect(
      formatSize({
        kind: 'label',
        mediaProfileId: 'sticker-57x25',
        widthMm: 57,
        heightMm: 25,
        shape: 'rect',
        cornerRadiusMm: 0,
      }),
    ).toBe('57×25 mm');
  });
});
