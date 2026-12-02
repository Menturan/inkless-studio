import { PathData, pathSymbol } from '../tic-tac-toe/pathSymbol';
import type { Block, LayoutContext } from '../types';

export const DOTS_SIZES = ['small', 'medium', 'large'] as const;
export type DotsSize = (typeof DOTS_SIZES)[number];
/** Dots per side. */
export const DOTS_PER_SIDE: Record<DotsSize, number> = { small: 5, medium: 7, large: 9 };

const DOT_RADIUS = 5;
const MAX_SPACING = 72;

export interface DotsGeometry {
  count: number;
  spacing: number;
  left: number;
  width: number;
  height: number;
}

export function dotsGeometry(context: LayoutContext, size: DotsSize): DotsGeometry {
  const count = DOTS_PER_SIDE[size];
  const spacing = Math.min(
    MAX_SPACING,
    Math.floor((context.width - 2 * DOT_RADIUS - 4) / (count - 1)),
  );
  const span = (count - 1) * spacing + 2 * DOT_RADIUS;
  return {
    count,
    spacing,
    left: Math.floor((context.width - span) / 2),
    width: span,
    height: span,
  };
}

/** A square of big dots (one filled symbol); players draw the lines. */
export function dotsAndBoxesBlock(context: LayoutContext, size: DotsSize): Block {
  const g = dotsGeometry(context, size);
  const path = new PathData();
  for (let row = 0; row < g.count; row++) {
    for (let column = 0; column < g.count; column++) {
      path.circle(DOT_RADIUS + column * g.spacing, DOT_RADIUS + row * g.spacing, DOT_RADIUS);
    }
  }
  return {
    elements: [
      pathSymbol(context, {
        x: g.left,
        y: 0,
        width: g.width,
        height: g.height,
        path,
        mode: 'fill',
        name: 'Dots',
      }),
    ],
    height: g.height,
  };
}
