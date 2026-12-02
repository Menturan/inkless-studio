import type { PicturePoint } from './picture';

export const DOT_COUNTS = { few: 15, some: 30, many: 50 } as const;
export type DotAmount = keyof typeof DOT_COUNTS;
export const DOT_AMOUNTS = ['few', 'some', 'many'] as const;

/** Turns sharper than this (degrees) count as corners that keep a dot of their own. */
const CORNER_DEGREES = 38;
const WINDOW = 2;

function distance(a: PicturePoint, b: PicturePoint): number {
  return Math.hypot(a[0] - b[0], a[1] - b[1]);
}

/** Indices of sharp corners, strongest first (the closed outline wraps around). */
function cornerIndices(ring: readonly PicturePoint[]): number[] {
  const count = ring.length;
  const at = (index: number): PicturePoint => {
    const point = ring[((index % count) + count) % count];
    if (point === undefined) throw new Error('Empty outline');
    return point;
  };
  const turning = ring.map((_, i) => {
    const before = at(i - WINDOW);
    const here = at(i);
    const after = at(i + WINDOW);
    const v1 = [here[0] - before[0], here[1] - before[1]];
    const v2 = [after[0] - here[0], after[1] - here[1]];
    const cos =
      ((v1[0] ?? 0) * (v2[0] ?? 0) + (v1[1] ?? 0) * (v2[1] ?? 0)) /
      (Math.hypot(v1[0] ?? 0, v1[1] ?? 0) * Math.hypot(v2[0] ?? 0, v2[1] ?? 0) || 1);
    return (Math.acos(Math.max(-1, Math.min(1, cos))) * 180) / Math.PI;
  });
  const corners: number[] = [];
  turning.forEach((angle, i) => {
    if (angle < CORNER_DEGREES) return;
    for (let k = -WINDOW - 1; k <= WINDOW + 1; k++) {
      const other = turning[(((i + k) % count) + count) % count] ?? 0;
      if (k !== 0 && (other > angle || (other === angle && k < 0))) return;
    }
    corners.push(i);
  });
  return corners.sort((a, b) => (turning[b] ?? 0) - (turning[a] ?? 0) || a - b);
}

/**
 * Picks `count` dots along a closed outline: the sharpest corners first (so a star keeps its tips),
 * then the rest spread evenly by arc length between them. The first outline point (the top of the
 * picture) is always dot 1; the result is in path order.
 */
export function pickDots(outline: readonly PicturePoint[], count: number): PicturePoint[] {
  const ring = outline;
  const total = ring.length;
  if (count >= total) return [...ring];
  const arc: number[] = [0];
  for (let i = 1; i <= total; i++) {
    const a = ring[i - 1];
    const b = ring[i % total];
    if (a === undefined || b === undefined) throw new Error('Empty outline');
    arc.push((arc[i - 1] ?? 0) + distance(a, b));
  }
  const length = arc[total] ?? 1;
  const spacing = length / count;
  // Anchors: dot 1 plus corners that are not too close to each other or to dot 1.
  const anchors: number[] = [0];
  const arcOf = (index: number): number => arc[index] ?? 0;
  const apart = (index: number): boolean =>
    anchors.every((anchor) => {
      const d = Math.abs(arcOf(index) - arcOf(anchor));
      return Math.min(d, length - d) >= spacing * 0.8;
    });
  for (const corner of cornerIndices(ring)) {
    if (anchors.length >= Math.floor(count / 2)) break;
    if (apart(corner)) anchors.push(corner);
  }
  anchors.sort((a, b) => a - b);
  const anchorArcs = anchors.map(arcOf);
  // Share the remaining dots between the gaps in proportion to their length.
  const gaps = anchorArcs.map(
    (start, i) => (i + 1 < anchorArcs.length ? (anchorArcs[i + 1] ?? length) : length) - start,
  );
  const remaining = count - anchors.length;
  const ideal = gaps.map((gap) => (gap / length) * count - 1);
  const extra = ideal.map((value) => Math.max(0, Math.floor(value)));
  let missing = remaining - extra.reduce((sum, value) => sum + value, 0);
  const byFraction = ideal
    .map((value, i) => ({ i, fraction: value - Math.floor(Math.max(0, value)) }))
    .sort((a, b) => b.fraction - a.fraction || a.i - b.i);
  for (let k = 0; missing > 0 && byFraction.length > 0; k = (k + 1) % byFraction.length) {
    const entry = byFraction[k];
    if (entry === undefined) break;
    extra[entry.i] = (extra[entry.i] ?? 0) + 1;
    missing -= 1;
  }
  for (let k = 0; missing < 0 && k < 10 * count; k++) {
    // Too many (rounding): take from the gaps with the most extra dots.
    let best = 0;
    extra.forEach((value, i) => {
      if (value > (extra[best] ?? 0)) best = i;
    });
    if ((extra[best] ?? 0) === 0) break;
    extra[best] = (extra[best] ?? 0) - 1;
    missing += 1;
  }
  const pointAt = (position: number): PicturePoint => {
    let index = 0;
    while (index < total - 1 && arcOf(index + 1) < position) index += 1;
    const a = ring[index];
    const b = ring[(index + 1) % total];
    if (a === undefined || b === undefined) throw new Error('Empty outline');
    const span = arcOf(index + 1) - arcOf(index);
    const t = span === 0 ? 0 : (position - arcOf(index)) / span;
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  };
  const dots: PicturePoint[] = [];
  anchors.forEach((anchor, i) => {
    const point = ring[anchor];
    if (point === undefined) return;
    dots.push(point);
    const inGap = extra[i] ?? 0;
    for (let j = 1; j <= inGap; j++) {
      dots.push(pointAt(arcOf(anchor) + ((gaps[i] ?? 0) * j) / (inGap + 1)));
    }
  });
  return dots;
}
