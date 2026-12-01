import { DEFAULT_DOTS_PER_MM } from '../../media/geometry';

/** Width and height of an ID-1 card (bank, ID and loyalty cards), in millimetres. */
export const CARD_MM = { long: 85.6, short: 53.98 };
/** Length of the line measured in ruler mode, in millimetres. */
export const RULER_MM = 50;
/** What browsers assume (96 CSS pixels per inch); the start value before matching. */
export const ASSUMED_PX_PER_MM = 96 / 25.4;
export const MIN_PX_PER_MM = 2;
export const MAX_PX_PER_MM = 12;
/** One press of − or +. */
export const PX_PER_MM_STEP = 0.01;
/** How close the zoom must be to count as actual size (relative). */
const ACTUAL_SIZE_TOLERANCE = 0.005;

export function clampPxPerMm(pxPerMm: number): number {
  const stepped = Math.round(pxPerMm / PX_PER_MM_STEP) * PX_PER_MM_STEP;
  return Math.min(MAX_PX_PER_MM, Math.max(MIN_PX_PER_MM, Number(stepped.toFixed(2))));
}

/** Canvas scale (screen pixels per printer dot) at which the page shows at its real size. */
export function actualSizeScale(pxPerMm: number): number {
  return pxPerMm / DEFAULT_DOTS_PER_MM;
}

export function isActualSize(scale: number, pxPerMm: number | null): boolean {
  if (pxPerMm === null) return false;
  const actual = actualSizeScale(pxPerMm);
  return Math.abs(scale - actual) / actual < ACTUAL_SIZE_TOLERANCE;
}

/**
 * Which way the card outline lies: lengthways when it fits `availablePx`, otherwise upright
 * (phones are narrower than a card), so its width is always a whole card edge.
 */
export function cardOutline(pxPerMm: number, availablePx: number) {
  const lengthways = CARD_MM.long * pxPerMm <= availablePx;
  const widthMm = lengthways ? CARD_MM.long : CARD_MM.short;
  const heightMm = lengthways ? CARD_MM.short : CARD_MM.long;
  return { widthMm, width: widthMm * pxPerMm, height: heightMm * pxPerMm };
}
