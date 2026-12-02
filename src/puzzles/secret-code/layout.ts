import type { DocElement } from '../../document/schema';
import { FONT_DISPLAY, FONT_MONO, estimateTextHeight, textElement } from '../layoutKit';
import { shuffle } from '../random';
import { PathData, pathSymbol } from '../tic-tac-toe/pathSymbol';
import type { Block, LayoutContext, PrintLocale, Random } from '../types';
import {
  MORSE,
  SHAPE_GLYPH_COUNT,
  addMorseGlyph,
  addShapeGlyph,
  morseWidth,
  type GlyphPaths,
  type MorseSize,
} from './glyphs';
import { alphabetFor, plainMessage, type Token } from './text';

export const SYMBOL_SETS = ['shapes', 'numbers', 'morse'] as const;
export type SymbolSet = (typeof SYMBOL_SETS)[number];

const LINE_WIDTH = 3;
const ANSWER_SIZE = 28;
const KEY_HEADING_SIZE = 22;
const KEY_LETTER_SIZE = 22;
const KEY_ROW = 36;
const WORD_GAP = 0.55;
/** Space under a glyph for writing the letter, then the line, then room before the next row. */
const WRITING_SPACE = 26;
const AFTER_LINE = 18;

const MORSE_MESSAGE: MorseSize = { dot: 5, dash: 14, gap: 4, thickness: 5 };
const MORSE_KEY: MorseSize = { dot: 3, dash: 9, gap: 3, thickness: 3 };

interface SetMetrics {
  /** Preferred cell width in dots, never smaller than `min`. */
  width: number;
  min: number;
}

const METRICS: Record<SymbolSet, SetMetrics> = {
  shapes: { width: 46, min: 32 },
  numbers: { width: 46, min: 30 },
  morse: { width: 72, min: 40 },
};

const KEY_CELL: Record<SymbolSet, number> = { shapes: 70, numbers: 70, morse: 88 };

/** Which glyph each letter gets: shapes are shuffled by the seed, numbers and morse are fixed. */
export interface Cipher {
  set: SymbolSet;
  letters: readonly string[];
  /** For shapes: the glyph index per letter. */
  glyphs: readonly number[];
}

export function createCipher(set: SymbolSet, locale: PrintLocale, random: Random): Cipher {
  const letters = alphabetFor(locale);
  const order = shuffle(
    random,
    Array.from({ length: SHAPE_GLYPH_COUNT }, (_, i) => i),
  );
  return { set, letters, glyphs: set === 'shapes' ? order.slice(0, letters.length) : [] };
}

function cipherIndex(cipher: Cipher, letter: string): number {
  return cipher.letters.indexOf(letter);
}

/** Adds one letter's glyph into the paths; returns the text to place when the glyph is a number. */
function drawGlyph(
  context: LayoutContext,
  paths: GlyphPaths,
  texts: DocElement[],
  cipher: Cipher,
  letter: string,
  cx: number,
  cy: number,
  box: number,
  originY: number,
): void {
  const index = cipherIndex(cipher, letter);
  switch (cipher.set) {
    case 'shapes': {
      const r = Math.max(6, (box - 10) / 2);
      addShapeGlyph(paths, cipher.glyphs[index] ?? 0, cx, cy, r);
      return;
    }
    case 'numbers':
      texts.push(
        textElement(context, {
          x: cx - box / 2,
          y: originY + cy - 13,
          width: box,
          text: String(index + 1),
          fontSize: 26,
          fontFamily: FONT_DISPLAY,
          fontStyle: 'bold',
          align: 'center',
          lineHeight: 1,
          name: 'Code number',
        }),
      );
      return;
    case 'morse':
      addMorseGlyph(paths, MORSE[letter] ?? '', cx, cy, MORSE_MESSAGE);
  }
}

interface Row {
  /** Items with their left edge. */
  items: { token: Token; x: number }[];
}

/** Packs words into rows; a word longer than a row is split (reported through `split`). */
function packRows(
  words: readonly (readonly Token[])[],
  cell: number,
  width: number,
): { rows: Row[]; split: boolean } {
  const itemWidth = (token: Token): number => (token.kind === 'letter' ? cell : cell * 0.5);
  const gap = cell * WORD_GAP;
  const rows: Row[] = [];
  let current: Row = { items: [] };
  let x = 0;
  let split = false;
  const newRow = (): void => {
    if (current.items.length > 0) rows.push(current);
    current = { items: [] };
    x = 0;
  };
  for (const word of words) {
    const wordWidth = word.reduce((sum, token) => sum + itemWidth(token), 0);
    if (current.items.length > 0 && x + gap + wordWidth > width) newRow();
    if (current.items.length > 0) x += gap;
    for (const token of word) {
      if (x + itemWidth(token) > width + 0.01) {
        split = true;
        newRow();
      }
      current.items.push({ token, x });
      x += itemWidth(token);
    }
  }
  newRow();
  return { rows, split };
}

/** The cell width: the preferred one, shrunk so the longest word fits a row when possible. */
function cellWidth(set: SymbolSet, words: readonly (readonly Token[])[], width: number): number {
  const { width: preferred } = METRICS[set];
  let min = METRICS[set].min;
  if (set === 'morse') {
    // Only as wide as the widest letter of this message needs.
    for (const word of words) {
      for (const token of word) {
        if (token.kind === 'letter') {
          min = Math.max(min, morseWidth(MORSE[token.letter] ?? '', MORSE_MESSAGE) + 6);
        }
      }
    }
  }
  let longest = 1;
  for (const word of words) {
    const units = word.reduce((sum, token) => sum + (token.kind === 'letter' ? 1 : 0.5), 0);
    longest = Math.max(longest, units);
  }
  return Math.max(min, Math.min(preferred, Math.floor(width / longest)));
}

export interface SecretCodeBuild {
  puzzle: Block;
  answers: Block;
  /** A word had to be split across two lines. */
  split: boolean;
}

/** The glyph paths of an area as symbols: strokes (outlines, lines) and solid fills. */
function symbolElements(
  context: LayoutContext,
  paths: GlyphPaths,
  x: number,
  y: number,
  width: number,
  height: number,
): DocElement[] {
  const elements: DocElement[] = [];
  if (!paths.stroke.isEmpty) {
    elements.push(
      pathSymbol(context, {
        x,
        y,
        width,
        height,
        path: paths.stroke,
        mode: 'stroke',
        strokeWidth: LINE_WIDTH,
        name: 'Code outline',
      }),
    );
  }
  if (!paths.fill.isEmpty) {
    elements.push(
      pathSymbol(context, {
        x,
        y,
        width,
        height,
        path: paths.fill,
        mode: 'fill',
        name: 'Code glyph',
      }),
    );
  }
  return elements;
}

export function secretCodeBlocks(
  context: LayoutContext,
  words: readonly (readonly Token[])[],
  cipher: Cipher,
  keyHeading: string,
): SecretCodeBuild {
  const width = context.width;
  const cell = cellWidth(cipher.set, words, width);
  const { rows, split } = packRows(words, cell, width);
  const elements: DocElement[] = [];
  const glyphHeight = cell - 2;
  const pitch = glyphHeight + WRITING_SPACE + AFTER_LINE;
  let y = 0;
  for (const row of rows) {
    const paths: GlyphPaths = { stroke: new PathData(), fill: new PathData() };
    const texts: DocElement[] = [];
    for (const { token, x } of row.items) {
      if (token.kind === 'other') {
        texts.push(
          textElement(context, {
            x,
            y: y + glyphHeight / 2 - 15,
            width: cell * 0.5,
            text: token.text,
            fontSize: 30,
            fontFamily: FONT_DISPLAY,
            fontStyle: 'bold',
            align: 'center',
            lineHeight: 1,
            name: 'Code punctuation',
          }),
        );
        continue;
      }
      drawGlyph(
        context,
        paths,
        texts,
        cipher,
        token.letter,
        x + cell / 2,
        glyphHeight / 2,
        cell,
        y,
      );
      const lineY = glyphHeight + WRITING_SPACE;
      paths.stroke.segment(x + 4, lineY, x + cell - 4, lineY);
    }
    elements.push(...texts, ...symbolElements(context, paths, 0, y, width, pitch));
    y += pitch;
  }
  const keyBlock = keyElements(context, cipher, keyHeading);
  const gap = 24;
  const puzzleElements = [...elements];
  const keyTop = y + gap;
  puzzleElements.push(
    ...keyBlock.elements.map((element) => ({ ...element, y: element.y + keyTop })),
  );
  const puzzle: Block = { elements: puzzleElements, height: keyTop + keyBlock.height };

  const text = plainMessage(words);
  const answerHeight = estimateTextHeight(text, ANSWER_SIZE, width, 1.3);
  const answers: Block = {
    elements: [
      textElement(context, {
        x: 0,
        y: 0,
        width,
        text,
        fontSize: ANSWER_SIZE,
        fontFamily: FONT_DISPLAY,
        fontStyle: 'bold',
        lineHeight: 1.3,
        name: 'Message',
      }),
    ],
    height: answerHeight,
  };
  return { puzzle, answers, split };
}

/** The key: every letter of the alphabet next to its glyph, in a grid. */
function keyElements(context: LayoutContext, cipher: Cipher, heading: string): Block {
  const width = context.width;
  const cellW = KEY_CELL[cipher.set];
  const columns = Math.max(1, Math.floor(width / cellW));
  const elements: DocElement[] = [
    textElement(context, {
      x: 0,
      y: 0,
      width,
      text: heading,
      fontSize: KEY_HEADING_SIZE,
      fontFamily: FONT_DISPLAY,
      fontStyle: 'bold',
      align: 'center',
      lineHeight: 1,
      name: 'Key heading',
    }),
  ];
  const top = KEY_HEADING_SIZE + 14;
  const paths: GlyphPaths = { stroke: new PathData(), fill: new PathData() };
  const rows = Math.ceil(cipher.letters.length / columns);
  const left = Math.floor((width - columns * cellW) / 2);
  cipher.letters.forEach((letter, index) => {
    const column = index % columns;
    const row = Math.floor(index / columns);
    const x = left + column * cellW;
    const rowTop = top + row * KEY_ROW;
    if (cipher.set === 'numbers') {
      elements.push(
        textElement(context, {
          x,
          y: rowTop + (KEY_ROW - KEY_LETTER_SIZE) / 2,
          width: cellW,
          text: `${letter}=${String(index + 1)}`,
          fontSize: KEY_LETTER_SIZE,
          fontFamily: FONT_MONO,
          fontStyle: 'bold',
          align: 'center',
          lineHeight: 1,
          name: 'Key entry',
        }),
      );
      return;
    }
    elements.push(
      textElement(context, {
        x,
        y: rowTop + (KEY_ROW - KEY_LETTER_SIZE) / 2,
        width: 24,
        text: letter,
        fontSize: KEY_LETTER_SIZE,
        fontFamily: FONT_MONO,
        fontStyle: 'bold',
        align: 'center',
        lineHeight: 1,
        name: 'Key letter',
      }),
    );
    const glyphX = x + 28;
    if (cipher.set === 'shapes') {
      addShapeGlyph(paths, cipher.glyphs[index] ?? 0, glyphX + 16, rowTop + KEY_ROW / 2, 13);
    } else {
      const code = MORSE[letter] ?? '';
      const w = morseWidth(code, MORSE_KEY);
      addMorseGlyph(paths, code, glyphX + w / 2, rowTop + KEY_ROW / 2, MORSE_KEY);
    }
  });
  const height = top + rows * KEY_ROW;
  elements.push(...symbolElements(context, paths, 0, 0, width, height));
  return { elements, height };
}
