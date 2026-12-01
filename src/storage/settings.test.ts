import { describe, expect, it } from 'vitest';
import { db } from './db';
import { InvalidSettingsError } from './errors';
import { getSettings, updateSettings } from './settings';
import { setUpEmptyDatabase } from './testFixtures';

setUpEmptyDatabase();

const DEFAULTS = {
  printerDriverId: null,
  rotate180: false,
  lastMediaProfileId: null,
  colorScheme: 'auto',
  heatProtection: true,
  experimentalLabelMode: false,
  snapToGuides: true,
  stripMediaProfileId: null,
  screenPxPerMm: null,
};

describe('settings', () => {
  it('returns defaults when nothing is stored', async () => {
    expect(await getSettings()).toEqual(DEFAULTS);
  });

  it('stores patches and keeps the other values', async () => {
    await updateSettings({ colorScheme: 'dark' });
    const result = await updateSettings({ rotate180: true, printerDriverId: 'mxw01' });
    expect(result).toEqual({
      ...DEFAULTS,
      colorScheme: 'dark',
      rotate180: true,
      printerDriverId: 'mxw01',
    });
    expect(await getSettings()).toEqual(result);
  });

  it('falls back to the default for invalid stored values, key by key', async () => {
    await db.settings.bulkPut([
      { key: 'colorScheme', value: 'purple' },
      { key: 'heatProtection', value: 'yes' },
      { key: 'rotate180', value: true },
      { key: 'unknownKey', value: 1 },
    ]);
    expect(await getSettings()).toEqual({ ...DEFAULTS, rotate180: true });
  });

  it('stores the strip paper roll and falls back to null for a non-string', async () => {
    expect((await updateSettings({ stripMediaProfileId: 'custom-1' })).stripMediaProfileId).toBe(
      'custom-1',
    );
    await db.settings.put({ key: 'stripMediaProfileId', value: 5 });
    expect((await getSettings()).stripMediaProfileId).toBeNull();
  });

  it('rejects invalid patches without writing', async () => {
    await expect(updateSettings({ colorScheme: 'purple' } as never)).rejects.toBeInstanceOf(
      InvalidSettingsError,
    );
    await expect(updateSettings({ nope: true } as never)).rejects.toBeInstanceOf(
      InvalidSettingsError,
    );
    expect(await db.settings.count()).toBe(0);
  });
});
