import type { DocElement } from '../../document/schema';
import { FONT_BODY, FONT_DISPLAY, THICK_LINE, cellText, squareGrid } from '../layoutKit';
import type { Block, LayoutContext } from '../types';
import { EMPTY } from './solver';
import type { BinaryPuzzle } from './generate';

const MAX_CELL = 56;

function gridBlock(
  context: LayoutContext,
  size: number,
  digits: readonly number[],
  givens: readonly number[] | null,
): Block {
  const cell = Math.min(MAX_CELL, Math.floor((context.width - THICK_LINE) / size));
  const side = cell * size;
  const left = Math.floor((context.width - side) / 2);
  const top = THICK_LINE / 2;
  const elements: DocElement[] = squareGrid(context, {
    x: left,
    y: top,
    columns: size,
    rows: size,
    cell,
  });
  const fontSize = Math.round(cell * 0.7);
  digits.forEach((digit, index) => {
    if (digit === EMPTY) return;
    const given = givens?.[index] !== EMPTY;
    elements.push(
      cellText(context, {
        x: left + (index % size) * cell,
        y: top + Math.floor(index / size) * cell,
        cellWidth: cell,
        cellHeight: cell,
        text: String(digit),
        fontSize,
        fontFamily: given ? FONT_DISPLAY : FONT_BODY,
        fontStyle: given ? 'bold' : 'normal',
      }),
    );
  });
  return { elements, height: side + THICK_LINE };
}

export function binaryPuzzleBlock(context: LayoutContext, puzzle: BinaryPuzzle): Block {
  return gridBlock(context, puzzle.size, puzzle.givens, null);
}

/** The full solution: given digits bold, the others in the lighter body face. */
export function binaryAnswersBlock(context: LayoutContext, puzzle: BinaryPuzzle): Block {
  return gridBlock(context, puzzle.size, puzzle.solution, puzzle.givens);
}
