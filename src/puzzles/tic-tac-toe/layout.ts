import type { DocElement } from '../../document/schema';
import { THICK_LINE, lineElement, rectElement } from '../layoutKit';
import type { Block, LayoutContext } from '../types';
import { linesSymbol } from './pathSymbol';

export const BOARD_GAP = 32;
const ROW_GAP = 28;
/** Cells across a "five in a row" grid; the square cells then fill the width. */
export const FIVE_COLUMNS = 9;

export interface BoardsGeometry {
  cell: number;
  side: number;
  left: number;
  rows: number;
  height: number;
}

export function boardsGeometry(context: LayoutContext, boards: number): BoardsGeometry {
  const columnWidth = Math.floor((context.width - BOARD_GAP) / 2);
  const cell = Math.floor((columnWidth - THICK_LINE) / 3);
  const side = cell * 3;
  const rows = Math.ceil(boards / 2);
  return {
    cell,
    side,
    left: Math.floor((context.width - (2 * side + BOARD_GAP)) / 2),
    rows,
    height: rows * side + (rows - 1) * ROW_GAP + THICK_LINE,
  };
}

/** Boards of 3 × 3 cells (the "#" shape), two columns. */
export function threeInARowBlock(context: LayoutContext, boards: number): Block {
  const g = boardsGeometry(context, boards);
  const elements: DocElement[] = [];
  for (let index = 0; index < boards; index++) {
    const x = g.left + (index % 2) * (g.side + BOARD_GAP);
    const y = THICK_LINE / 2 + Math.floor(index / 2) * (g.side + ROW_GAP);
    for (const offset of [g.cell, 2 * g.cell]) {
      elements.push(
        lineElement(context, {
          x1: x + offset,
          y1: y,
          x2: x + offset,
          y2: y + g.side,
          strokeWidth: THICK_LINE,
          name: 'Board line',
        }),
        lineElement(context, {
          x1: x,
          y1: y + offset,
          x2: x + g.side,
          y2: y + offset,
          strokeWidth: THICK_LINE,
          name: 'Board line',
        }),
      );
    }
  }
  return { elements, height: g.height };
}

export interface FiveGeometry {
  cell: number;
  columns: number;
  rows: number;
  left: number;
  width: number;
  height: number;
}

export function fiveGeometry(context: LayoutContext, lengthMm: number): FiveGeometry {
  const cell = Math.floor((context.width - THICK_LINE) / FIVE_COLUMNS);
  const rows = Math.max(3, Math.floor((lengthMm * context.dotsPerMm) / cell));
  return {
    cell,
    columns: FIVE_COLUMNS,
    rows,
    left: Math.floor((context.width - FIVE_COLUMNS * cell) / 2),
    width: FIVE_COLUMNS * cell,
    height: rows * cell,
  };
}

/**
 * A square-celled grid, as wide as the strip allows and about `lengthMm` long. The lines are cut
 * into bands no taller than the grid is wide: a symbol is a square, and the composer centres a
 * block by the squares' extents, so none may be wider than the drawing.
 */
export function fiveInARowBlock(context: LayoutContext, lengthMm: number): Block {
  const g = fiveGeometry(context, lengthMm);
  const top = THICK_LINE / 2;
  const bandRows = Math.max(1, Math.floor(g.width / g.cell));
  const verticals = Array.from({ length: g.columns - 1 }, (_, i) => (i + 1) * g.cell);
  const elements: DocElement[] = [];
  for (let first = 0; first < g.rows; first += bandRows) {
    const rows = Math.min(bandRows, g.rows - first);
    const horizontals = Array.from({ length: rows }, (_, i) => i * g.cell).filter(
      (offset) => first > 0 || offset > 0,
    );
    elements.push(
      linesSymbol(context, {
        x: g.left,
        y: top + first * g.cell,
        width: g.width,
        height: rows * g.cell,
        verticals,
        horizontals,
        strokeWidth: 2,
        name: 'Grid lines',
      }),
    );
  }
  elements.push(
    rectElement(context, {
      x: g.left,
      y: top,
      width: g.width,
      height: g.height,
      stroke: 'black',
      strokeWidth: THICK_LINE,
      name: 'Grid border',
    }),
  );
  return { elements, height: g.height + THICK_LINE };
}
