import { describe, expect, it } from 'vitest';
import type { DocFormat } from '../../document/schema';
import { BUILT_IN_MEDIA_PROFILES } from '../../media/presets';
import { formatForProfile } from '../../media/geometry';
import type { MediaProfile } from '../../media/types';
import { builtInRoll } from '../testUtils';
import { resolveMedia, rollSizeDiffers } from './resolveMedia';

const STICKER = builtInRoll('sticker-57x25');
const CUSTOM: MediaProfile = {
  ...STICKER,
  id: 'custom-1',
  name: 'Mine',
  builtIn: false,
  heightMm: 40,
};
const ROLLS = [...BUILT_IN_MEDIA_PROFILES, CUSTOM];

describe('resolveMedia', () => {
  it('prints a strip on the continuous roll with the page length as height', () => {
    const profile = resolveMedia({ kind: 'strip', lengthDots: 480 }, ROLLS);
    expect(profile.id).toBe('continuous-58');
    expect(profile.heightMm).toBe(60);
  });

  it('prints a banner on the continuous roll with the page length as height', () => {
    const profile = resolveMedia({ kind: 'banner', lengthDots: 2400 }, ROLLS);
    expect(profile.id).toBe('continuous-58');
    expect(profile.heightMm).toBe(300);
  });

  it('uses the roll a label was designed for, with its stored calibration', () => {
    const calibrated: MediaProfile = {
      ...STICKER,
      calibration: { startOffsetMm: 1, pitchAdjustMm: 0.2, sideOffsetMm: 0 },
    };
    const profile = resolveMedia(formatForProfile(STICKER), [calibrated, CUSTOM]);
    expect(profile).toBe(calibrated);
  });

  it('builds a profile from the label snapshot when the roll was deleted', () => {
    const format: DocFormat = {
      kind: 'label',
      mediaProfileId: 'gone',
      widthMm: CUSTOM.widthMm,
      heightMm: CUSTOM.heightMm,
      shape: CUSTOM.shape,
      cornerRadiusMm: CUSTOM.cornerRadiusMm,
    };
    const profile = resolveMedia(format, BUILT_IN_MEDIA_PROFILES);
    expect(profile).toMatchObject({
      id: 'gone',
      kind: 'die-cut',
      widthMm: 57,
      heightMm: 40,
      shape: 'rounded',
      cornerRadiusMm: 2,
      calibration: { startOffsetMm: 0, pitchAdjustMm: 0, sideOffsetMm: 0 },
    });
  });

  it('lets the user choose another roll', () => {
    const format = formatForProfile(STICKER);
    expect(resolveMedia(format, ROLLS, 'custom-1')).toBe(CUSTOM);
    expect(resolveMedia({ kind: 'strip', lengthDots: 240 }, ROLLS, 'custom-1')).toMatchObject({
      id: 'custom-1',
      heightMm: 30,
    });
  });

  it('ignores a chosen roll that no longer exists', () => {
    expect(resolveMedia(formatForProfile(STICKER), ROLLS, 'gone').id).toBe('sticker-57x25');
  });
});

describe('rollSizeDiffers', () => {
  it('flags a roll whose labels are another size than the design', () => {
    expect(rollSizeDiffers(formatForProfile(STICKER), CUSTOM)).toBe(true);
    expect(rollSizeDiffers(formatForProfile(STICKER), STICKER)).toBe(false);
  });

  it('never flags strips and banners', () => {
    expect(rollSizeDiffers({ kind: 'strip', lengthDots: 100 }, CUSTOM)).toBe(false);
  });
});
