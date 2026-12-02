import { describe, expect, it } from 'vitest';
import { isUnsupportedModel } from './unsupportedModels';

describe('isUnsupportedModel', () => {
  it('rejects wide and A4 printers by name prefix', () => {
    for (const name of ['MX03', 'GT08', 'GT09-1', 'GT10', 'GW08', 'XW005A']) {
      expect(isUnsupportedModel(name)).toBe(true);
    }
  });

  it('accepts everything else, including unnamed devices', () => {
    for (const name of ['MXW01', 'MX10', 'GB03', 'GT01', 'X6', undefined]) {
      expect(isUnsupportedModel(name)).toBe(false);
    }
  });
});
