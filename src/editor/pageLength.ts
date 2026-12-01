import { DEFAULT_DOTS_PER_MM } from '../media/geometry';

/** Shortest strip or banner, in dots. */
export const MIN_LENGTH_DOTS = 8;
/** Longest strip or banner, in dots. */
export const MAX_LENGTH_DOTS = 65_535;

/** `dots` kept within the allowed lengths, and never below `floorDots` (e.g. the content's end). */
export function clampLengthDots(dots: number, floorDots = 0): number {
  const min = Math.min(MAX_LENGTH_DOTS, Math.max(MIN_LENGTH_DOTS, Math.ceil(floorDots)));
  return Math.min(MAX_LENGTH_DOTS, Math.max(min, Math.round(dots)));
}

/**
 * The length after dragging the length tab `deltaPx` screen pixels at `scale` screen pixels per
 * dot, snapped to whole millimetres and never shorter than `floorDots`.
 */
export function draggedLengthDots(
  startDots: number,
  deltaPx: number,
  scale: number,
  floorDots: number,
): number {
  const mm = Math.round((startDots + deltaPx / scale) / DEFAULT_DOTS_PER_MM);
  return clampLengthDots(mm * DEFAULT_DOTS_PER_MM, floorDots);
}

/** The length `stepMm` whole millimetres on from `dots` (negative is shorter), never below `floorDots`. */
export function steppedLengthDots(dots: number, stepMm: number, floorDots: number): number {
  const mm = Math.round(dots / DEFAULT_DOTS_PER_MM) + stepMm;
  return clampLengthDots(mm * DEFAULT_DOTS_PER_MM, floorDots);
}
