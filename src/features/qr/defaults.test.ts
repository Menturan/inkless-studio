import { describe, expect, it } from 'vitest';
import { DEFAULT_QR_STYLE, QR_STYLE_PRESETS } from './defaults';
import { qrStyleSchema } from '../../document/schema';

describe('QR defaults', () => {
  it('has a valid default style', () => {
    expect(qrStyleSchema.parse(DEFAULT_QR_STYLE)).toEqual(DEFAULT_QR_STYLE);
    expect(DEFAULT_QR_STYLE.errorCorrection).toBe('M');
    expect(DEFAULT_QR_STYLE.margin).toBe(2);
    expect(DEFAULT_QR_STYLE.logoAssetId).toBeNull();
  });

  it('has valid presets with unique ids, starting with Classic', () => {
    expect(QR_STYLE_PRESETS.map((preset) => preset.label)).toEqual([
      'Classic',
      'Rounded',
      'Dots',
      'Soft',
    ]);
    expect(new Set(QR_STYLE_PRESETS.map((preset) => preset.id)).size).toBe(4);
    for (const preset of QR_STYLE_PRESETS) {
      expect(qrStyleSchema.parse(preset.style)).toEqual(preset.style);
    }
    expect(QR_STYLE_PRESETS[0]?.style).toEqual(DEFAULT_QR_STYLE);
  });
});
