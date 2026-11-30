import { describe, expect, it } from 'vitest';
import { BUILT_IN_MEDIA_PROFILES } from './presets';
import { mediaProfileSchema, NEUTRAL_CALIBRATION } from './types';

describe('BUILT_IN_MEDIA_PROFILES', () => {
  it('has seven profiles with unique, kebab-case ids', () => {
    const ids = BUILT_IN_MEDIA_PROFILES.map((profile) => profile.id);
    expect(ids).toEqual([
      'continuous-58',
      'sticker-57x25',
      'sticker-57x30',
      'sticker-50x30',
      'sticker-40x30',
      'sticker-round-30',
      'sticker-round-40',
    ]);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) expect(id).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
  });

  it.each(BUILT_IN_MEDIA_PROFILES.map((profile) => [profile.id, profile] as const))(
    '%s is valid, built in and uncalibrated',
    (_id, profile) => {
      expect(mediaProfileSchema.parse(profile)).toEqual(profile);
      expect(profile.builtIn).toBe(true);
      expect(profile.calibration).toEqual(NEUTRAL_CALIBRATION);
    },
  );

  it('describes round stickers as circles with equal sides', () => {
    for (const profile of BUILT_IN_MEDIA_PROFILES.filter((p) => p.shape === 'circle')) {
      expect(profile.widthMm).toBe(profile.heightMm);
      expect(profile.kind).toBe('die-cut');
    }
  });
});
