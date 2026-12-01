import { useMemo } from 'react';
import type { MediaProfile } from '../../media/types';
import { useSettings } from '../../storage';
import { useMediaProfileList } from './useActiveCalibration';

/** The roll every strip and banner is designed for when none is chosen. */
export const DEFAULT_STRIP_PROFILE_ID = 'continuous-58';

/** The continuous rolls a strip or banner can be printed on. */
export function continuousRolls(profiles: readonly MediaProfile[]): MediaProfile[] {
  return profiles.filter((profile) => profile.kind === 'continuous');
}

/**
 * The chosen continuous roll; the default roll when nothing is chosen or the chosen roll is gone
 * or not continuous. `undefined` only if even the default roll is missing.
 */
export function pickStripPaper(
  profiles: readonly MediaProfile[],
  id: string | null,
): MediaProfile | undefined {
  const rolls = continuousRolls(profiles);
  return (
    rolls.find((roll) => roll.id === id) ??
    rolls.find((roll) => roll.id === DEFAULT_STRIP_PROFILE_ID)
  );
}

/** The paper a strip or banner prints on (global setting, not per design). */
export function useStripPaper(): MediaProfile | undefined {
  const settings = useSettings();
  const profiles = useMediaProfileList();
  const id = settings?.stripMediaProfileId ?? null;
  return useMemo(() => pickStripPaper(profiles, id), [profiles, id]);
}
