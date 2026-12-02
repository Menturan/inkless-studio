import type { DocElement } from '../../document/schema';
import {
  FONT_BODY,
  FONT_DISPLAY,
  THICK_LINE,
  cellText,
  rectElement,
  squareGrid,
  textElement,
} from '../layoutKit';
import type { Block, LayoutContext, PrintLocale } from '../types';
import type { NonogramPuzzle } from './generate';

const CLUE_FONT = 16;
const CLUE_LINE = 17;
/** Width of one digit of the clue font, rounded up. */
const DIGIT = 10;
const CLUE_GAP = 4;

function numbersOf(clue: readonly number[]): number[] {
  return clue.length === 0 ? [0] : [...clue];
}

/**
 * Clues left of the rows and above the columns, the grid as large as the width allows, a bold
 * line every five cells.
 */
export function nonogramPuzzleBlock(context: LayoutContext, puzzle: NonogramPuzzle): Block {
  const n = puzzle.size;
  const rows = puzzle.rowClues.map(numbersOf);
  const columns = puzzle.columnClues.map(numbersOf);
  const widest = Math.max(...[...rows, ...columns].flat().map((v) => String(v).length));
  // Single digits get about 1 mm between them so "2 2" never reads as "22"; two-digit
  // clues (15 × 15) need every dot for the grid, and a 10 already stands apart.
  const slot = widest * DIGIT + (widest === 1 ? 8 : 3);
  const rowCount = Math.max(...rows.map((clue) => clue.length));
  const columnCount = Math.max(...columns.map((clue) => clue.length));
  const clueWidth = rowCount * slot + CLUE_GAP;
  const cell = Math.floor((context.width - clueWidth - THICK_LINE) / n);
  const left = context.width - THICK_LINE / 2 - n * cell;
  const top = columnCount * CLUE_LINE + CLUE_GAP + THICK_LINE / 2;

  const elements: DocElement[] = squareGrid(context, {
    x: left,
    y: top,
    columns: n,
    rows: n,
    cell,
    thickEvery: 5,
  });
  const clue = (x: number, y: number, width: number, height: number, value: number): void => {
    elements.push(
      cellText(context, {
        x,
        y,
        cellWidth: width,
        cellHeight: height,
        text: String(value),
        fontSize: CLUE_FONT,
        fontFamily: FONT_BODY,
      }),
    );
  };
  rows.forEach((numbers, r) => {
    numbers.forEach((value, i) => {
      const fromRight = numbers.length - i;
      clue(left - CLUE_GAP - fromRight * slot, top + r * cell, slot, cell, value);
    });
  });
  columns.forEach((numbers, c) => {
    numbers.forEach((value, i) => {
      const fromBottom = numbers.length - i;
      clue(
        left + c * cell - (slot - cell) / 2,
        top - CLUE_GAP - fromBottom * CLUE_LINE,
        slot,
        CLUE_LINE,
        value,
      );
    });
  });
  return { elements, height: top + n * cell + THICK_LINE / 2 };
}

/** The filled grid at full width, with the picture's name above it. */
export function nonogramAnswersBlock(
  context: LayoutContext,
  puzzle: NonogramPuzzle,
  locale: PrintLocale,
): Block {
  const n = puzzle.size;
  const cell = Math.floor((context.width - THICK_LINE) / n);
  const side = cell * n;
  const left = Math.floor((context.width - side) / 2);
  const titleHeight = 40;
  const top = titleHeight + THICK_LINE / 2;
  const elements: DocElement[] = [
    textElement(context, {
      x: 0,
      y: 4,
      width: context.width,
      text: locale === 'sv' ? puzzle.picture.sv : puzzle.picture.en,
      fontSize: 28,
      fontFamily: FONT_DISPLAY,
      fontStyle: 'bold',
      align: 'center',
      lineHeight: 1,
      name: 'Picture name',
    }),
  ];
  puzzle.grid.forEach((row, r) => {
    let c = 0;
    while (c < n) {
      if (row[c] !== true) {
        c++;
        continue;
      }
      let end = c;
      while (end < n && row[end] === true) end++;
      elements.push(
        rectElement(context, {
          x: left + c * cell,
          y: top + r * cell,
          width: (end - c) * cell,
          height: cell,
          fill: 'black',
          name: 'Filled cells',
        }),
      );
      c = end;
    }
  });
  elements.push(
    ...squareGrid(context, { x: left, y: top, columns: n, rows: n, cell, thickEvery: 5 }),
  );
  return { elements, height: top + side + THICK_LINE / 2 };
}
