import type { DocFormat } from '../../document/schema';
import { BUILT_IN_MEDIA_PROFILES } from '../../media/presets';
import { DEFAULT_DOTS_PER_MM, dotsToMm } from '../../media/geometry';
import { NEUTRAL_CALIBRATION, type MediaProfile } from '../../media/types';

/** The roll strips and banners print on unless the user picks another. */
export const CONTINUOUS_ROLL_ID = 'continuous-58';

/** Liner gap assumed when a design's roll no longer exists (only its size is known). */
const FALLBACK_GAP_MM = 3;

function continuousRoll(rolls: readonly MediaProfile[]): MediaProfile {
  const found =
    rolls.find((roll) => roll.id === CONTINUOUS_ROLL_ID) ??
    BUILT_IN_MEDIA_PROFILES.find((roll) => roll.id === CONTINUOUS_ROLL_ID);
  if (found === undefined) throw new Error('The built-in continuous roll is missing');
  return found;
}

/**
 * The paper a design prints on. `chosenId` is a roll the user picked on the print screen.
 * - strip and banner: the continuous roll (or the chosen one) with the page length as height;
 * - label: the roll the design was made for, or a profile built from the label snapshot when
 *   that roll has been deleted.
 */
export function resolveMedia(
  format: DocFormat,
  rolls: readonly MediaProfile[],
  chosenId: string | null = null,
  dotsPerMm = DEFAULT_DOTS_PER_MM,
): MediaProfile {
  const chosen = chosenId === null ? undefined : rolls.find((roll) => roll.id === chosenId);
  if (format.kind !== 'label') {
    return {
      ...(chosen ?? continuousRoll(rolls)),
      heightMm: dotsToMm(format.lengthDots, dotsPerMm),
    };
  }
  if (chosen !== undefined) return chosen;
  const designed = rolls.find((roll) => roll.id === format.mediaProfileId);
  if (designed !== undefined) return designed;
  return {
    id: format.mediaProfileId,
    name: `Label ${String(format.widthMm)} × ${String(format.heightMm)} mm`,
    kind: 'die-cut',
    widthMm: format.widthMm,
    heightMm: format.heightMm,
    gapMm: FALLBACK_GAP_MM,
    shape: format.shape,
    cornerRadiusMm: format.cornerRadiusMm,
    calibration: NEUTRAL_CALIBRATION,
    builtIn: false,
  };
}

/** True when the roll's labels are a different size than the label the design was made for. */
export function rollSizeDiffers(format: DocFormat, profile: MediaProfile): boolean {
  if (format.kind !== 'label') return false;
  return (
    Math.abs(format.widthMm - profile.widthMm) > 0.05 ||
    Math.abs(format.heightMm - profile.heightMm) > 0.05
  );
}
