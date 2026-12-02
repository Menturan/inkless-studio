import { lettersOf } from '../words/letters';
import type { DocElement } from '../../document/schema';
import {
  FONT_BODY,
  FONT_MONO,
  THICK_LINE,
  cellText,
  estimateTextHeight,
  rectElement,
  snap,
  textElement,
} from '../layoutKit';
import type { Block, LayoutContext } from '../types';
import type { WordSearchPuzzle } from './generate';

const LIST_FONT = 22;
const LIST_GAP = 16;

function gridGeometry(context: LayoutContext, size: number) {
  const cell = Math.floor((context.width - THICK_LINE) / size);
  const side = cell * size;
  return {
    cell,
    left: Math.floor((context.width - side) / 2),
    top: THICK_LINE / 2,
    side,
    fontSize: Math.min(36, Math.floor(cell * 0.85)),
  };
}

function gridBlock(context: LayoutContext, puzzle: WordSearchPuzzle, inverted: boolean): Block {
  const { cell, left, top, side, fontSize } = gridGeometry(context, puzzle.size);
  const elements: DocElement[] = [];
  const marked = new Set(inverted ? puzzle.placed.flatMap((placed) => placed.cells) : []);
  puzzle.letters.forEach((letter, index) => {
    const x = left + (index % puzzle.size) * cell;
    const y = top + Math.floor(index / puzzle.size) * cell;
    const isMarked = marked.has(index);
    if (isMarked) {
      elements.push(
        rectElement(context, {
          x: x + 1,
          y: y + 1,
          width: cell - 2,
          height: cell - 2,
          fill: 'black',
          name: 'Marked cell',
        }),
      );
    }
    elements.push(
      cellText(context, {
        x,
        y,
        cellWidth: cell,
        cellHeight: cell,
        text: letter,
        fontSize,
        fontFamily: FONT_MONO,
        fontStyle: 'bold',
        fill: isMarked ? 'white' : 'black',
      }),
    );
  });
  elements.push(
    rectElement(context, {
      x: left,
      y: top,
      width: side,
      height: side,
      stroke: 'black',
      strokeWidth: THICK_LINE,
      name: 'Grid border',
    }),
  );
  return { elements, height: side + THICK_LINE };
}

/** Generous width of a bold capital letter in the list font, as a share of the font size. */
const LIST_GLYPH = 0.7;
const LIST_INDENT = 6;

/** Estimated width in dots of a word in the list. */
export function listWordWidth(letters: number): number {
  return Math.ceil(letters * LIST_FONT * LIST_GLYPH);
}

/** 3, 2 or 1 columns: the most that still fit the longest word without wrapping. */
export function listColumns(width: number, longest: number, count: number): number {
  const options = count > 6 ? [3, 2, 1] : [2, 1];
  const fitting = options.find(
    (columns) => listWordWidth(longest) <= Math.floor(width / columns) - LIST_INDENT,
  );
  return fitting ?? 1;
}

/** The word list in columns under the grid, alphabetical. */
function wordListBlock(context: LayoutContext, puzzle: WordSearchPuzzle): Block {
  const words = puzzle.placed
    .map((placed) => placed.word)
    .sort((a, b) => a.localeCompare(b, context.locale));
  if (words.length === 0) return { elements: [], height: 0 };
  const longest = Math.max(...words.map((word) => lettersOf(word).length));
  const columns = listColumns(context.width, longest, words.length);
  const perColumn = Math.ceil(words.length / columns);
  const columnWidth = Math.floor(context.width / columns);
  const elements: DocElement[] = [];
  for (let column = 0; column < columns; column++) {
    const part = words.slice(column * perColumn, (column + 1) * perColumn);
    if (part.length === 0) continue;
    elements.push(
      textElement(context, {
        x: snap(column * columnWidth + 6),
        y: 0,
        width: columnWidth - 6,
        text: part.join('\n'),
        fontSize: LIST_FONT,
        fontFamily: FONT_BODY,
        fontStyle: 'bold',
        lineHeight: 1.4,
        name: 'Word list',
      }),
    );
  }
  return {
    elements,
    height: estimateTextHeight(
      Array.from({ length: perColumn }, () => 'W').join('\n'),
      LIST_FONT,
      columnWidth,
      1.4,
    ),
  };
}

export function wordSearchPuzzleBlock(context: LayoutContext, puzzle: WordSearchPuzzle): Block {
  const grid = gridBlock(context, puzzle, false);
  const list = wordListBlock(context, puzzle);
  if (list.height === 0) return grid;
  const shift = grid.height + LIST_GAP;
  return {
    elements: [...grid.elements, ...list.elements.map((e) => ({ ...e, y: e.y + shift }))],
    height: shift + list.height,
  };
}

/** The grid with the placed words as black cells and white letters. */
export function wordSearchAnswersBlock(context: LayoutContext, puzzle: WordSearchPuzzle): Block {
  return gridBlock(context, puzzle, true);
}
