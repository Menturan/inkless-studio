import type { QrStyle } from '../../document/schema';

export const DEFAULT_QR_STYLE: QrStyle = {
  dotType: 'square',
  cornerSquareType: 'square',
  cornerDotType: 'square',
  errorCorrection: 'M',
  logoAssetId: null,
  margin: 2,
};

export interface QrStylePreset {
  id: string;
  label: string;
  style: QrStyle;
}

export const QR_STYLE_PRESETS: readonly QrStylePreset[] = [
  { id: 'classic', label: 'Classic', style: DEFAULT_QR_STYLE },
  {
    id: 'rounded',
    label: 'Rounded',
    style: {
      ...DEFAULT_QR_STYLE,
      dotType: 'rounded',
      cornerSquareType: 'extra-rounded',
      cornerDotType: 'dot',
    },
  },
  {
    id: 'dots',
    label: 'Dots',
    style: {
      ...DEFAULT_QR_STYLE,
      dotType: 'dots',
      cornerSquareType: 'dot',
      cornerDotType: 'dot',
    },
  },
  {
    id: 'soft',
    label: 'Soft',
    style: {
      ...DEFAULT_QR_STYLE,
      dotType: 'extra-rounded',
      cornerSquareType: 'extra-rounded',
      cornerDotType: 'dot',
      errorCorrection: 'Q',
    },
  },
];
