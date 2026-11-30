import type { MediaProfile } from '../../media/types';

/** "57 × 25 mm · gap 3.0 mm" for sticker rolls, "57 mm wide" for continuous paper. */
export function describeRoll(roll: MediaProfile): string {
  if (roll.kind === 'continuous') return `${String(roll.widthMm)} mm wide · continuous`;
  const size = `${String(roll.widthMm)} × ${String(roll.heightMm)} mm`;
  return `${size} · gap ${roll.gapMm.toFixed(1)} mm`;
}
