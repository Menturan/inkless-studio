import type { DocElement } from '../../document/schema';
import { FONT_BODY, FONT_DISPLAY, THICK_LINE, cellText, squareGrid } from '../layoutKit';
import type { Block, LayoutContext } from '../types';
import type { SudokuPuzzle } from './generate';

const SIZE = 9;

interface Geometry {
  cell: number;
  left: number;
  top: number;
  height: number;
}

/** The grid fills the usable width; the border's outer half-width stays inside it. */
function geometry(context: LayoutContext): Geometry {
  const cell = Math.floor((context.width - THICK_LINE) / SIZE);
  const side = cell * SIZE;
  return {
    cell,
    left: Math.floor((context.width - side) / 2),
    top: THICK_LINE / 2,
    height: side + THICK_LINE,
  };
}

function gridBlock(
  context: LayoutContext,
  digits: readonly number[],
  givens: readonly number[] | null,
): Block {
  const g = geometry(context);
  const elements: DocElement[] = squareGrid(context, {
    x: g.left,
    y: g.top,
    columns: SIZE,
    rows: SIZE,
    cell: g.cell,
    thickEvery: 3,
  });
  const fontSize = Math.round(g.cell * 0.8);
  digits.forEach((digit, index) => {
    if (digit === 0) return;
    const given = givens?.[index] !== 0;
    elements.push(
      cellText(context, {
        x: g.left + (index % SIZE) * g.cell,
        y: g.top + Math.floor(index / SIZE) * g.cell,
        cellWidth: g.cell,
        cellHeight: g.cell,
        text: String(digit),
        fontSize,
        fontFamily: given ? FONT_DISPLAY : FONT_BODY,
        fontStyle: given ? 'bold' : 'normal',
      }),
    );
  });
  return { elements, height: g.height };
}

export function sudokuPuzzleBlock(context: LayoutContext, puzzle: SudokuPuzzle): Block {
  return gridBlock(context, puzzle.givens, null);
}

/** The full solution: givens bold, filled digits in the lighter body face. */
export function sudokuAnswersBlock(context: LayoutContext, puzzle: SudokuPuzzle): Block {
  return gridBlock(context, puzzle.solution, puzzle.givens);
}
