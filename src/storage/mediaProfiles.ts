import { mediaProfileSchema, type MediaProfile } from '../media/types';
import { db } from './db';
import { BuiltInMediaProfileError, InvalidMediaProfileError } from './errors';

/**
 * Profiles stored by the user: custom ones, and calibrated copies of built-ins (stored under
 * the built-in's id). Rows that fail validation are skipped and logged.
 */
export async function listStoredMediaProfiles(): Promise<MediaProfile[]> {
  const profiles: MediaProfile[] = [];
  for (const row of await db.mediaProfiles.toArray()) {
    const parsed = mediaProfileSchema.safeParse(row);
    if (parsed.success) profiles.push(parsed.data);
    else console.error('Skipping unreadable stored media profile', parsed.error.issues);
  }
  return profiles;
}

export async function saveMediaProfile(profile: MediaProfile): Promise<MediaProfile> {
  const parsed = mediaProfileSchema.safeParse(profile);
  if (!parsed.success) throw new InvalidMediaProfileError(parsed.error.issues);
  await db.mediaProfiles.put(parsed.data);
  return parsed.data;
}

/** Deletes a custom profile. Built-ins cannot be deleted, only reset. */
export async function deleteMediaProfile(id: string): Promise<void> {
  await db.transaction('rw', db.mediaProfiles, async () => {
    const row = await db.mediaProfiles.get(id);
    if (row === undefined) return;
    if (mediaProfileSchema.parse(row).builtIn) throw new BuiltInMediaProfileError(id);
    await db.mediaProfiles.delete(id);
  });
}

/** Drops the stored (calibrated) copy so the built-in preset applies again. */
export async function resetMediaProfile(id: string): Promise<void> {
  await db.mediaProfiles.delete(id);
}

/**
 * Built-ins in their given order, each replaced by its stored copy when there is one, followed
 * by the remaining stored profiles sorted by name.
 */
export function mergeMediaProfiles(
  builtIns: readonly MediaProfile[],
  stored: readonly MediaProfile[],
): MediaProfile[] {
  const storedById = new Map(stored.map((profile) => [profile.id, profile]));
  const builtInIds = new Set(builtIns.map((profile) => profile.id));
  const custom = stored
    .filter((profile) => !builtInIds.has(profile.id))
    .toSorted((a, b) => a.name.localeCompare(b.name));
  return [...builtIns.map((profile) => storedById.get(profile.id) ?? profile), ...custom];
}
