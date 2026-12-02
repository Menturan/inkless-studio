/**
 * Darkness levels 1–5 as heating energy and print speed. Untested starting values gathered
 * from other projects: about 24000 is the common default, higher is darker, but values close
 * to 0xFFFF have been reported to print lighter again. Speed 32 is what most projects use.
 */
const ENERGY_BY_LEVEL = [8000, 12000, 16000, 24000, 32000] as const;
const PRINT_SPEED = 32;

export interface DarknessSettings {
  energy: number;
  speed: number;
}

export function darknessSettings(level: number): DarknessSettings | null {
  const energy = Number.isInteger(level) ? ENERGY_BY_LEVEL[level - 1] : undefined;
  return energy === undefined ? null : { energy, speed: PRINT_SPEED };
}
