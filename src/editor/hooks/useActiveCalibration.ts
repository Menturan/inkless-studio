import { useMemo } from 'react';
import type { DocumentContent } from '../../document/schema';
import { BUILT_IN_MEDIA_PROFILES } from '../../media/presets';
import { NEUTRAL_CALIBRATION, type Calibration, type MediaProfile } from '../../media/types';
import { mergeMediaProfiles, useMediaProfiles } from '../../storage';

/** The calibration a design prints with: its own override, else its roll's, else neutral. */
export function calibrationFor(
  content: DocumentContent,
  profiles: readonly MediaProfile[],
): Calibration {
  if (content.printSettings.calibration !== null) return content.printSettings.calibration;
  if (content.format.kind !== 'label') return NEUTRAL_CALIBRATION;
  const profileId = content.format.mediaProfileId;
  return profiles.find((profile) => profile.id === profileId)?.calibration ?? NEUTRAL_CALIBRATION;
}

export function useMediaProfileList(): MediaProfile[] {
  const stored = useMediaProfiles();
  return useMemo(() => mergeMediaProfiles(BUILT_IN_MEDIA_PROFILES, stored ?? []), [stored]);
}

export function useActiveCalibration(content: DocumentContent): Calibration {
  const profiles = useMediaProfileList();
  return useMemo(() => calibrationFor(content, profiles), [content, profiles]);
}
