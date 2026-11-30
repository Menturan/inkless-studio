/** Geometry of the built-in shapes, in the element's own coordinates (origin top-left). */

export interface InnerBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

/**
 * The box a shape's geometry lives in: the element's box pulled in by half the stroke, so the
 * outer edge of the stroke lies exactly on the element's bounds.
 */
export function innerBox(width: number, height: number, strokeWidth: number): InnerBox {
  const half = strokeWidth / 2;
  return {
    x: half,
    y: half,
    width: Math.max(1, width - strokeWidth),
    height: Math.max(1, height - strokeWidth),
  };
}

export function trianglePoints(box: InnerBox): number[] {
  return [
    box.x + box.width / 2,
    box.y,
    box.x + box.width,
    box.y + box.height,
    box.x,
    box.y + box.height,
  ];
}

const STAR_POINTS = 5;
const STAR_INNER_RATIO = 0.4;

/** A five-pointed star stretched to fill the box. */
export function starPoints(box: InnerBox): number[] {
  const raw: [number, number][] = [];
  for (let index = 0; index < STAR_POINTS * 2; index += 1) {
    const radius = index % 2 === 0 ? 1 : STAR_INNER_RATIO;
    const angle = -Math.PI / 2 + (index * Math.PI) / STAR_POINTS;
    raw.push([Math.cos(angle) * radius, Math.sin(angle) * radius]);
  }
  const xs = raw.map(([x]) => x);
  const ys = raw.map(([, y]) => y);
  const minX = Math.min(...xs);
  const minY = Math.min(...ys);
  const spanX = Math.max(...xs) - minX;
  const spanY = Math.max(...ys) - minY;
  return raw.flatMap(([x, y]) => [
    box.x + ((x - minX) / spanX) * box.width,
    box.y + ((y - minY) / spanY) * box.height,
  ]);
}

/** A heart in a 100 × 100 box; scale it to the element. */
export const HEART_PATH =
  'M50 100 C15 70 0 45 0 28 C0 10 14 0 28 0 C38 0 46 5 50 12 C54 5 62 0 72 0 C86 0 100 10 100 28 C100 45 85 70 50 100 Z';
export const HEART_SIZE = 100;

export function dashFor(strokeWidth: number): number[] {
  return [Math.max(strokeWidth * 3, 6), Math.max(strokeWidth * 2, 4)];
}
