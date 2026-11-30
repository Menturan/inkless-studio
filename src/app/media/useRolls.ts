import { useMemo } from 'react';
import { BUILT_IN_MEDIA_PROFILES } from '../../media/presets';
import type { MediaProfile } from '../../media/types';
import { mergeMediaProfiles, useMediaProfiles } from '../../storage';

/** Built-in and stored paper rolls, merged; `undefined` until storage has been read. */
export function useRolls(): MediaProfile[] | undefined {
  const stored = useMediaProfiles();
  return useMemo(
    () => (stored === undefined ? undefined : mergeMediaProfiles(BUILT_IN_MEDIA_PROFILES, stored)),
    [stored],
  );
}
