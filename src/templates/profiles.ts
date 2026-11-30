import { BUILT_IN_MEDIA_PROFILES } from '../media/presets';
import type { MediaProfile } from '../media/types';

/** A built-in media profile; templates refer to papers by their stable ids. */
export function profileById(id: string): MediaProfile {
  const profile = BUILT_IN_MEDIA_PROFILES.find((candidate) => candidate.id === id);
  if (!profile) throw new Error(`Unknown built-in media profile "${id}".`);
  return profile;
}
