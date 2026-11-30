import { NEUTRAL_CALIBRATION, type MediaProfile } from './types';

const DEFAULT_GAP_MM = 3;

/** A die-cut sticker roll with rounded corners. */
function roundedSticker(id: string, name: string, widthMm: number, heightMm: number): MediaProfile {
  return {
    id,
    name,
    kind: 'die-cut',
    widthMm,
    heightMm,
    gapMm: DEFAULT_GAP_MM,
    shape: 'rounded',
    cornerRadiusMm: 2,
    calibration: NEUTRAL_CALIBRATION,
    builtIn: true,
  };
}

/** A die-cut roll of round stickers. */
function roundSticker(id: string, name: string, diameterMm: number): MediaProfile {
  return {
    id,
    name,
    kind: 'die-cut',
    widthMm: diameterMm,
    heightMm: diameterMm,
    gapMm: DEFAULT_GAP_MM,
    shape: 'circle',
    cornerRadiusMm: 0,
    calibration: NEUTRAL_CALIBRATION,
    builtIn: true,
  };
}

/** Papers that ship with the app. Ids are stable: saved designs refer to them. */
export const BUILT_IN_MEDIA_PROFILES: readonly MediaProfile[] = [
  {
    id: 'continuous-58',
    name: 'Plain roll 57/58 mm',
    kind: 'continuous',
    // The height is only the default label length; the roll has no fixed label size.
    widthMm: 57,
    heightMm: 30,
    // Tear margin between copies.
    gapMm: 4,
    shape: 'rect',
    cornerRadiusMm: 0,
    calibration: NEUTRAL_CALIBRATION,
    builtIn: true,
  },
  // The owner's roll. The liner gap has not been measured yet, 3 mm is a guess that the
  // calibration print corrects.
  roundedSticker('sticker-57x25', 'Sticker roll 57 × 25 mm', 57, 25),
  roundedSticker('sticker-57x30', 'Sticker roll 57 × 30 mm', 57, 30),
  roundedSticker('sticker-50x30', 'Sticker roll 50 × 30 mm', 50, 30),
  roundedSticker('sticker-40x30', 'Sticker roll 40 × 30 mm', 40, 30),
  roundSticker('sticker-round-30', 'Round stickers Ø 30 mm', 30),
  roundSticker('sticker-round-40', 'Round stickers Ø 40 mm', 40),
];
