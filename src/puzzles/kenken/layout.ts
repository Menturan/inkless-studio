import type { DocElement } from '../../document/schema';
import {
  FONT_BODY,
  FONT_DISPLAY,
  THICK_LINE,
  cellText,
  lineElement,
  squareGrid,
  textElement,
} from '../layoutKit';
import type { Block, LayoutContext } from '../types';
import type { Cage, KenkenPuzzle } from './generate';

interface Geometry {
  n: number;
  cell: number;
  left: number;
  top: number;
  height: number;
  labelFont: number;
}

function geometry(context: LayoutContext, n: number): Geometry {
  const cell = Math.floor((context.width - THICK_LINE) / n);
  return {
    n,
    cell,
    left: Math.floor((context.width - cell * n) / 2),
    top: THICK_LINE / 2,
    height: cell * n + THICK_LINE,
    labelFont: n === 6 ? 18 : n === 5 ? 20 : 24,
  };
}

function labelOf(cage: Cage): string {
  return `${String(cage.target)}${cage.operator}`;
}

/** Thick lines on every cell edge that separates two cages, joined into long runs. */
function cageBorders(context: LayoutContext, g: Geometry, cageOf: readonly number[]): DocElement[] {
  const elements: DocElement[] = [];
  const at = (row: number, col: number): number => cageOf[row * g.n + col] ?? -1;
  for (let row = 1; row < g.n; row++) {
    let start = -1;
    for (let col = 0; col <= g.n; col++) {
      const edge = col < g.n && at(row - 1, col) !== at(row, col);
      if (edge && start < 0) start = col;
      if (!edge && start >= 0) {
        elements.push(
          lineElement(context, {
            x1: g.left + start * g.cell,
            y1: g.top + row * g.cell,
            x2: g.left + col * g.cell,
            y2: g.top + row * g.cell,
            strokeWidth: THICK_LINE,
            name: 'Cage border',
          }),
        );
        start = -1;
      }
    }
  }
  for (let col = 1; col < g.n; col++) {
    let start = -1;
    for (let row = 0; row <= g.n; row++) {
      const edge = row < g.n && at(row, col - 1) !== at(row, col);
      if (edge && start < 0) start = row;
      if (!edge && start >= 0) {
        elements.push(
          lineElement(context, {
            x1: g.left + col * g.cell,
            y1: g.top + start * g.cell,
            x2: g.left + col * g.cell,
            y2: g.top + row * g.cell,
            strokeWidth: THICK_LINE,
            name: 'Cage border',
          }),
        );
        start = -1;
      }
    }
  }
  return elements;
}

function block(context: LayoutContext, puzzle: KenkenPuzzle, showSolution: boolean): Block {
  const g = geometry(context, puzzle.size);
  const cageOf = new Array<number>(g.n * g.n).fill(-1);
  puzzle.cages.forEach((cage, index) => {
    for (const cell of cage.cells) cageOf[cell] = index;
  });
  const elements: DocElement[] = [
    ...squareGrid(context, { x: g.left, y: g.top, columns: g.n, rows: g.n, cell: g.cell }),
    ...cageBorders(context, g, cageOf),
  ];
  const digitFont = Math.round(g.cell * 0.5);
  for (const cage of puzzle.cages) {
    const first = cage.cells[0];
    if (first === undefined) continue;
    const single = cage.operator === '';
    for (const cell of cage.cells) {
      const x = g.left + (cell % g.n) * g.cell;
      const y = g.top + Math.floor(cell / g.n) * g.cell;
      const labelled = cell === first && !single && !showSolution;
      if (labelled) {
        elements.push(
          textElement(context, {
            x: x + 4,
            y: y + 3,
            width: g.cell - 6,
            text: labelOf(cage),
            fontSize: g.labelFont,
            fontFamily: FONT_BODY,
            fontStyle: 'bold',
            lineHeight: 1,
            name: 'Cage target',
          }),
        );
      }
      if (single || showSolution) {
        elements.push(
          cellText(context, {
            x,
            y,
            cellWidth: g.cell,
            cellHeight: g.cell,
            text: String(puzzle.solution[cell] ?? 0),
            fontSize: digitFont,
            fontFamily: single ? FONT_DISPLAY : FONT_BODY,
            fontStyle: single ? 'bold' : 'normal',
          }),
        );
      }
    }
  }
  return { elements, height: g.height };
}

export function kenkenPuzzleBlock(context: LayoutContext, puzzle: KenkenPuzzle): Block {
  return block(context, puzzle, false);
}

/** Every digit inside the cage borders; the targets are left out so the digits stay large at half size. */
export function kenkenAnswersBlock(context: LayoutContext, puzzle: KenkenPuzzle): Block {
  return block(context, puzzle, true);
}
