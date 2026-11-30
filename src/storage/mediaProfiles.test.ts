import { describe, expect, it, vi } from 'vitest';
import { NEUTRAL_CALIBRATION, type MediaProfile } from '../media/types';
import { db } from './db';
import { BuiltInMediaProfileError, InvalidMediaProfileError } from './errors';
import {
  deleteMediaProfile,
  listStoredMediaProfiles,
  mergeMediaProfiles,
  resetMediaProfile,
  saveMediaProfile,
} from './mediaProfiles';
import { setUpEmptyDatabase } from './testFixtures';

setUpEmptyDatabase();

function profile(id: string, overrides: Partial<MediaProfile> = {}): MediaProfile {
  return {
    id,
    name: id,
    kind: 'continuous',
    widthMm: 57,
    heightMm: 30,
    gapMm: 2,
    shape: 'rect',
    cornerRadiusMm: 0,
    calibration: NEUTRAL_CALIBRATION,
    builtIn: false,
    ...overrides,
  };
}

describe('mergeMediaProfiles', () => {
  const builtIns = [profile('roll', { builtIn: true }), profile('dots', { builtIn: true })];

  it('keeps built-ins in order when nothing is stored', () => {
    expect(mergeMediaProfiles(builtIns, [])).toEqual(builtIns);
  });

  it('replaces a built-in with its stored copy', () => {
    const calibrated = profile('roll', {
      builtIn: true,
      calibration: { ...NEUTRAL_CALIBRATION, startOffsetMm: 3 },
    });
    expect(mergeMediaProfiles(builtIns, [calibrated])).toEqual([calibrated, builtIns[1]]);
  });

  it('appends custom profiles sorted by name', () => {
    const merged = mergeMediaProfiles(builtIns, [
      profile('z', { name: 'Zebra' }),
      profile('a', { name: 'apple' }),
    ]);
    expect(merged.map((p) => p.id)).toEqual(['roll', 'dots', 'a', 'z']);
  });
});

describe('stored media profiles', () => {
  it('saves and lists', async () => {
    await saveMediaProfile(profile('mine'));
    expect(await listStoredMediaProfiles()).toEqual([profile('mine')]);
  });

  it('rejects invalid profiles', async () => {
    await expect(saveMediaProfile(profile('bad', { widthMm: 500 }))).rejects.toBeInstanceOf(
      InvalidMediaProfileError,
    );
    expect(await db.mediaProfiles.count()).toBe(0);
  });

  it('deletes custom profiles', async () => {
    await saveMediaProfile(profile('mine'));
    await deleteMediaProfile('mine');
    expect(await listStoredMediaProfiles()).toEqual([]);
  });

  it('refuses to delete a built-in, which can only be reset', async () => {
    await saveMediaProfile(profile('roll', { builtIn: true }));
    await expect(deleteMediaProfile('roll')).rejects.toBeInstanceOf(BuiltInMediaProfileError);
    expect(await db.mediaProfiles.count()).toBe(1);
    await resetMediaProfile('roll');
    expect(await db.mediaProfiles.count()).toBe(0);
  });

  it('skips and logs corrupt rows', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    await saveMediaProfile(profile('ok'));
    await db.mediaProfiles.add({ id: 'bad' } as never);
    expect((await listStoredMediaProfiles()).map((p) => p.id)).toEqual(['ok']);
    expect(log).toHaveBeenCalled();
  });
});
