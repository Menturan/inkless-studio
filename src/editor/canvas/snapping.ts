import type { Box } from '../state/elementOps';

export interface SnapGuide {
  orientation: 'vertical' | 'horizontal';
  /** Position in page dots along the axis the line crosses. */
  position: number;
}

export interface SnapOptions {
  /** `settings.snapToGuides`. */
  enabled: boolean;
  /** Pull distance in page dots (6 screen pixels divided by the zoom). */
  thresholdDots: number;
  page: { width: number; height: number };
  /** The printable band on a label wider than the band, else `null`. */
  band: { left: number; width: number } | null;
  /** Bounds of the other visible elements. */
  others: readonly Box[];
}

export interface SnapResult {
  dx: number;
  dy: number;
  guides: SnapGuide[];
}

interface AxisSnap {
  delta: number;
  position: number;
}

/** The closest target within the threshold for any of the moving box's edges or centre. */
function snapAxis(
  candidates: readonly number[],
  targets: readonly number[],
  threshold: number,
): AxisSnap | null {
  let best: AxisSnap | null = null;
  let bestDistance = Infinity;
  for (const candidate of candidates) {
    for (const target of targets) {
      const distance = Math.abs(target - candidate);
      if (distance <= threshold && distance < bestDistance) {
        bestDistance = distance;
        best = { delta: target - candidate, position: target };
      }
    }
  }
  return best;
}

function bandTargets(band: SnapOptions['band'], extent: number): number[] {
  if (band === null) return [];
  return [band.left, band.left + band.width].filter((value) => value > 0 && value < extent);
}

/**
 * How far to move `moving` so its edges or centre line up with the page edges and centre, the
 * printable band's edges, or other elements' edges and centres, with the guide lines to draw.
 */
export function snapBox(moving: Box, options: SnapOptions): SnapResult {
  if (!options.enabled) return { dx: 0, dy: 0, guides: [] };
  const { page, others, thresholdDots } = options;
  const targetsX = [
    0,
    page.width / 2,
    page.width,
    ...bandTargets(options.band, page.width),
    ...others.flatMap((box) => [box.x, box.x + box.width / 2, box.x + box.width]),
  ];
  const targetsY = [
    0,
    page.height / 2,
    page.height,
    ...others.flatMap((box) => [box.y, box.y + box.height / 2, box.y + box.height]),
  ];
  const x = snapAxis(
    [moving.x, moving.x + moving.width / 2, moving.x + moving.width],
    targetsX,
    thresholdDots,
  );
  const y = snapAxis(
    [moving.y, moving.y + moving.height / 2, moving.y + moving.height],
    targetsY,
    thresholdDots,
  );
  const guides: SnapGuide[] = [];
  if (x) guides.push({ orientation: 'vertical', position: x.position });
  if (y) guides.push({ orientation: 'horizontal', position: y.position });
  return { dx: x?.delta ?? 0, dy: y?.delta ?? 0, guides };
}

/** Screen pixels within which a drag is pulled to a guide. */
export const SNAP_THRESHOLD_PX = 6;
