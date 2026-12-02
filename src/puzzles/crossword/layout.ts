import type { DocElement } from '../../document/schema';
import {
  FONT_BODY,
  FONT_DISPLAY,
  THIN_LINE,
  cellText,
  estimateTextHeight,
  rectElement,
  stackBlocks,
  textElement,
} from '../layoutKit';
import type { Block, LayoutContext, PrintLocale } from '../types';
import type { CrosswordPuzzle, PlacedWord } from './generate';

const MAX_CELL = 48;
const CLUE_SIZE = 20;
const HEADING_SIZE = 22;

export const CLUE_HEADINGS: Record<PrintLocale, { across: string; down: string }> = {
  sv: { across: 'Vågrätt', down: 'Lodrätt' },
  en: { across: 'Across', down: 'Down' },
};

function gridBlock(context: LayoutContext, puzzle: CrosswordPuzzle, withLetters: boolean): Block {
  const cell = Math.min(MAX_CELL, Math.floor((context.width - THIN_LINE) / puzzle.columns));
  const left = Math.floor((context.width - cell * puzzle.columns) / 2);
  const top = THIN_LINE / 2;
  const numberSize = cell >= 40 ? 16 : 14;
  const starts = new Map<string, number>();
  for (const word of puzzle.words) {
    starts.set(`${String(word.row)},${String(word.column)}`, word.number);
  }
  const elements: DocElement[] = [];
  puzzle.cells.forEach((letter, index) => {
    if (letter === null) return;
    const row = Math.floor(index / puzzle.columns);
    const column = index % puzzle.columns;
    const x = left + column * cell;
    const y = top + row * cell;
    elements.push(
      rectElement(context, {
        x,
        y,
        width: cell,
        height: cell,
        stroke: 'black',
        strokeWidth: THIN_LINE,
        name: 'Crossword cell',
      }),
    );
    if (withLetters) {
      elements.push(
        cellText(context, {
          x,
          y: y + 2,
          cellWidth: cell,
          cellHeight: cell,
          text: letter,
          fontSize: Math.round(cell * 0.62),
          fontFamily: FONT_DISPLAY,
        }),
      );
    }
    const number = starts.get(`${String(row)},${String(column)}`);
    if (number !== undefined) {
      elements.push(
        textElement(context, {
          x: x + 3,
          y: y + 2,
          width: cell - 4,
          text: String(number),
          fontSize: numberSize,
          fontFamily: FONT_BODY,
          fontStyle: 'bold',
          lineHeight: 1,
          name: 'Clue number',
        }),
      );
    }
  });
  return { elements, height: puzzle.rows * cell + THIN_LINE };
}

function clueSection(context: LayoutContext, heading: string, words: readonly PlacedWord[]): Block {
  const body = words.map((word) => `${String(word.number)}. ${word.clue}`).join('\n');
  const headingHeight = Math.ceil(HEADING_SIZE * 1.2);
  return {
    elements: [
      textElement(context, {
        x: 0,
        y: 0,
        width: context.width,
        text: heading,
        fontSize: HEADING_SIZE,
        fontFamily: FONT_DISPLAY,
        fontStyle: 'bold',
        name: 'Clue heading',
      }),
      textElement(context, {
        x: 0,
        y: headingHeight + 2,
        width: context.width,
        text: body,
        fontSize: CLUE_SIZE,
        lineHeight: 1.25,
        name: 'Clues',
      }),
    ],
    height: headingHeight + 2 + estimateTextHeight(body, CLUE_SIZE, context.width, 1.25),
  };
}

export function crosswordPuzzleBlock(context: LayoutContext, puzzle: CrosswordPuzzle): Block {
  if (puzzle.rows === 0) return { elements: [], height: 0 };
  const headings = CLUE_HEADINGS[context.locale];
  const byNumber = (a: PlacedWord, b: PlacedWord): number => a.number - b.number;
  const across = puzzle.words.filter((word) => word.direction === 'across').sort(byNumber);
  const down = puzzle.words.filter((word) => word.direction === 'down').sort(byNumber);
  const sections = [
    gridBlock(context, puzzle, false),
    ...(across.length > 0 ? [clueSection(context, headings.across, across)] : []),
    ...(down.length > 0 ? [clueSection(context, headings.down, down)] : []),
  ];
  return stackBlocks(sections, 14);
}

/** The filled grid. */
export function crosswordAnswersBlock(context: LayoutContext, puzzle: CrosswordPuzzle): Block {
  if (puzzle.rows === 0) return { elements: [], height: 0 };
  return gridBlock(context, puzzle, true);
}
