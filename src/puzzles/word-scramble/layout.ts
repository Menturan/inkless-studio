import { lettersOf } from '../words/letters';
import type { DocElement } from '../../document/schema';
import {
  FONT_MONO,
  estimateTextHeight,
  lineElement,
  snap,
  stackBlocks,
  textElement,
} from '../layoutKit';
import type { Block, LayoutContext, PrintLocale } from '../types';
import type { WordScramblePuzzle } from './generate';

const LETTER_SIZE = 32;
const HINT_SIZE = 18;
/** Gap between a word's hint (or letters) and its blanks: about 1.5 mm. */
const BLANK_GAP = 12;
/** Gap before the next word: about 4 mm. */
const ROW_GAP = 32;
const GLYPH = 0.6;

const HINT_LABEL: Record<PrintLocale, string> = { sv: 'Ledtråd', en: 'Hint' };

function rowBlock(
  context: LayoutContext,
  scrambled: string,
  hint: string | null,
  length: number,
): Block {
  const elements: DocElement[] = [];
  const spacing = Math.max(
    2,
    Math.min(14, Math.floor(context.width / length - LETTER_SIZE * GLYPH - 1)),
  );
  elements.push(
    textElement(context, {
      x: 0,
      y: 0,
      width: context.width,
      text: lettersOf(scrambled).join(''),
      fontSize: LETTER_SIZE,
      fontFamily: FONT_MONO,
      fontStyle: 'bold',
      align: 'center',
      lineHeight: 1,
      letterSpacing: spacing,
      name: 'Scrambled word',
    }),
  );
  let y = LETTER_SIZE + 4;
  if (hint !== null) {
    elements.push(
      textElement(context, {
        x: 0,
        y,
        width: context.width,
        text: hint,
        fontSize: HINT_SIZE,
        align: 'center',
        fontStyle: 'italic',
        name: 'Hint',
      }),
    );
    y += estimateTextHeight(hint, HINT_SIZE, context.width, 1.2) + 2;
  }
  y += BLANK_GAP;
  const slot = Math.min(40, Math.floor(context.width / length));
  const total = slot * length;
  const left = Math.floor((context.width - total) / 2);
  for (let i = 0; i < length; i++) {
    elements.push(
      lineElement(context, {
        x1: snap(left + i * slot + 3),
        y1: y,
        x2: snap(left + (i + 1) * slot - 3),
        y2: y,
        strokeWidth: 3,
        name: 'Blank',
      }),
    );
  }
  return { elements, height: y + 3 + ROW_GAP };
}

export function wordScramblePuzzleBlock(
  context: LayoutContext,
  puzzle: WordScramblePuzzle,
  showHints: boolean,
): Block {
  const rows = puzzle.words.map((entry) =>
    rowBlock(
      context,
      entry.scrambled,
      showHints && entry.clue !== '' ? `${HINT_LABEL[context.locale]}: ${entry.clue}` : null,
      lettersOf(entry.word).length,
    ),
  );
  const stacked = stackBlocks(rows, 0);
  return { elements: stacked.elements, height: Math.max(0, stacked.height - ROW_GAP) };
}

/** The words, numbered, in one or two columns. */
export function wordScrambleAnswersBlock(
  context: LayoutContext,
  puzzle: WordScramblePuzzle,
): Block {
  const fontSize = 22;
  const lines = puzzle.words.map((entry, index) => `${String(index + 1)}. ${entry.word}`);
  const longest = Math.max(0, ...puzzle.words.map((entry) => lettersOf(entry.word).length));
  const columns = longest <= 8 ? 2 : 1;
  const perColumn = Math.ceil(lines.length / columns);
  const columnWidth = Math.floor(context.width / columns);
  const elements: DocElement[] = [];
  for (let column = 0; column < columns; column++) {
    const part = lines.slice(column * perColumn, (column + 1) * perColumn);
    if (part.length === 0) continue;
    elements.push(
      textElement(context, {
        x: column * columnWidth + 6,
        y: 0,
        width: columnWidth - 6,
        text: part.join('\n'),
        fontSize,
        fontFamily: FONT_MONO,
        fontStyle: 'bold',
        lineHeight: 1.5,
        name: 'Answer',
      }),
    );
  }
  return { elements, height: Math.ceil(perColumn * fontSize * 1.5) };
}
