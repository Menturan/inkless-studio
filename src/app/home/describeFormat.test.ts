import { describe, expect, it } from 'vitest';
import { formatForProfile } from '../../media/geometry';
import { builtInRoll } from '../testUtils';
import { describeFormat } from './describeFormat';

describe('describeFormat', () => {
  it('gives format and size in millimetres', () => {
    expect(describeFormat({ kind: 'strip', lengthDots: 1136 })).toBe('Strip 142 mm');
    expect(describeFormat({ kind: 'banner', lengthDots: 2480 })).toBe('Banner 310 mm');
    expect(describeFormat(formatForProfile(builtInRoll('sticker-57x25')))).toBe('Label 57 × 25 mm');
  });
});
