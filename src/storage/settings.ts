import { z } from '../lib/zod';
import { db } from './db';
import { InvalidSettingsError } from './errors';

const fields = {
  printerDriverId: z.string().nullable(),
  rotate180: z.boolean(),
  lastMediaProfileId: z.string().nullable(),
  colorScheme: z.enum(['auto', 'light', 'dark']),
  heatProtection: z.boolean(),
  experimentalLabelMode: z.boolean(),
  snapToGuides: z.boolean(),
  stripMediaProfileId: z.string().nullable(),
  /** CSS pixels per real millimetre on this device's screen, from "Match your screen". */
  screenPxPerMm: z.number().min(1).max(20).nullable(),
};

/** Every key falls back to its default when missing or invalid, independently of the others. */
export const settingsSchema = z.object({
  printerDriverId: fields.printerDriverId.catch(null),
  rotate180: fields.rotate180.catch(false),
  lastMediaProfileId: fields.lastMediaProfileId.catch(null),
  colorScheme: fields.colorScheme.catch('auto'),
  heatProtection: fields.heatProtection.catch(true),
  experimentalLabelMode: fields.experimentalLabelMode.catch(false),
  snapToGuides: fields.snapToGuides.catch(true),
  stripMediaProfileId: fields.stripMediaProfileId.catch(null),
  screenPxPerMm: fields.screenPxPerMm.catch(null),
});
export type Settings = z.infer<typeof settingsSchema>;

const settingsPatchSchema = z.object(fields).partial().strict();
export type SettingsPatch = z.input<typeof settingsPatchSchema>;

export async function getSettings(): Promise<Settings> {
  const rows = await db.settings.toArray();
  return settingsSchema.parse(Object.fromEntries(rows.map((row) => [row.key, row.value])));
}

export async function updateSettings(patch: SettingsPatch): Promise<Settings> {
  const parsed = settingsPatchSchema.safeParse(patch);
  if (!parsed.success) throw new InvalidSettingsError(parsed.error.issues);
  const rows = Object.entries(parsed.data).map(([key, value]) => ({ key, value }));
  await db.settings.bulkPut(rows);
  return getSettings();
}
