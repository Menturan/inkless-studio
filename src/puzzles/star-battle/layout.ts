import type { DocElement } from '../../document/schema';
import { THICK_LINE, THIN_LINE, symbolPath } from '../layoutKit';
import { num, squareFrame, type SquareFrame } from '../maze/frame';
import type { Block, LayoutContext } from '../types';
import type { StarBattlePuzzle } from './generate';

const MAX_CELL = 56;
/** Room around the grid for half of the thick border. */
const MARGIN = THICK_LINE;

interface Geometry {
  size: number;
  cell: number;
  left: number;
  top: number;
  side: number;
  frame: SquareFrame;
}

function geometry(context: LayoutContext, puzzle: StarBattlePuzzle): Geometry {
  const size = puzzle.size;
  const cell = Math.min(MAX_CELL, Math.floor((context.width - 2 * MARGIN) / size));
  const side = cell * size;
  const left = Math.floor((context.width - side) / 2);
  return {
    size,
    cell,
    left,
    top: MARGIN,
    side,
    frame: squareFrame(left - MARGIN, 0, side + 2 * MARGIN, side + 2 * MARGIN),
  };
}

/** Thin lines between every pair of cells. */
function thinPath(g: Geometry): string {
  const x0 = g.left - g.frame.left;
  const y0 = g.top - g.frame.top;
  let data = '';
  for (let i = 1; i < g.size; i++) {
    data += `M${num(x0 + i * g.cell)} ${num(y0)}v${String(g.side)}`;
    data += `M${num(x0)} ${num(y0 + i * g.cell)}h${String(g.side)}`;
  }
  return data;
}

/** Thick lines: the outer border and every edge between two regions, merged into runs. */
function thickPath(puzzle: StarBattlePuzzle, g: Geometry): string {
  const { size } = g;
  const x0 = g.left - g.frame.left;
  const y0 = g.top - g.frame.top;
  const region = (r: number, c: number): number =>
    r < 0 || c < 0 || r >= size || c >= size ? -1 : (puzzle.regions[r * size + c] ?? -1);
  let data = '';
  // Horizontal edges: line r lies between row r - 1 and row r.
  for (let r = 0; r <= size; r++) {
    let runStart = -1;
    for (let c = 0; c <= size; c++) {
      const wall = c < size && region(r - 1, c) !== region(r, c);
      if (wall && runStart < 0) runStart = c;
      if (!wall && runStart >= 0) {
        data += `M${num(x0 + runStart * g.cell)} ${num(y0 + r * g.cell)}H${num(x0 + c * g.cell)}`;
        runStart = -1;
      }
    }
  }
  // Vertical edges: line c lies between column c - 1 and column c.
  for (let c = 0; c <= size; c++) {
    let runStart = -1;
    for (let r = 0; r <= size; r++) {
      const wall = r < size && region(r, c - 1) !== region(r, c);
      if (wall && runStart < 0) runStart = r;
      if (!wall && runStart >= 0) {
        data += `M${num(x0 + c * g.cell)} ${num(y0 + runStart * g.cell)}V${num(y0 + r * g.cell)}`;
        runStart = -1;
      }
    }
  }
  return data;
}

function starPath(cx: number, cy: number, radius: number): string {
  const inner = radius * 0.4;
  const points: string[] = [];
  for (let i = 0; i < 10; i++) {
    const angle = (Math.PI * i) / 5;
    const r = i % 2 === 0 ? radius : inner;
    points.push(`${num(cx + r * Math.sin(angle))} ${num(cy - r * Math.cos(angle))}`);
  }
  return `M${points.join('L')}Z`;
}

function gridElements(context: LayoutContext, puzzle: StarBattlePuzzle, g: Geometry): DocElement[] {
  return [
    symbolPath(context, {
      x: g.frame.left,
      y: g.frame.top,
      size: g.frame.side,
      viewBox: g.frame.side,
      data: thinPath(g),
      strokeWidth: THIN_LINE,
      name: 'Grid lines',
    }),
    symbolPath(context, {
      x: g.frame.left,
      y: g.frame.top,
      size: g.frame.side,
      viewBox: g.frame.side,
      data: thickPath(puzzle, g),
      strokeWidth: THICK_LINE,
      name: 'Region borders',
    }),
  ];
}

export function starBattlePuzzleBlock(context: LayoutContext, puzzle: StarBattlePuzzle): Block {
  const g = geometry(context, puzzle);
  return { elements: gridElements(context, puzzle, g), height: g.side + 2 * MARGIN };
}

/** The grid with every star drawn as a solid star. */
export function starBattleAnswersBlock(context: LayoutContext, puzzle: StarBattlePuzzle): Block {
  const g = geometry(context, puzzle);
  const x0 = g.left - g.frame.left;
  const y0 = g.top - g.frame.top;
  const stars = puzzle.solution
    .map((cell) =>
      starPath(
        x0 + ((cell % g.size) + 0.5) * g.cell,
        y0 + (Math.floor(cell / g.size) + 0.5) * g.cell + g.cell * 0.03,
        g.cell * 0.4,
      ),
    )
    .join('');
  const star = symbolPath(context, {
    x: g.frame.left,
    y: g.frame.top,
    size: g.frame.side,
    viewBox: g.frame.side,
    data: stars,
    strokeWidth: 1,
    name: 'Stars',
  });
  return {
    elements: [...gridElements(context, puzzle, g), { ...star, mode: 'fill' }],
    height: g.side + 2 * MARGIN,
  };
}
