import type { DocElement, ShapeElement } from '../../document/schema';
import {
  FONT_BODY,
  FONT_DISPLAY,
  FONT_MONO,
  THICK_LINE,
  lineElement,
  rectElement,
  stackBlocks,
  textElement,
} from '../layoutKit';
import { linesSymbol } from '../tic-tac-toe/pathSymbol';
import type { Block, LayoutContext } from '../types';
import { BINGO_LETTERS, type BingoCard } from './generate';

const HEADER_HEIGHT = 44;
const CARD_GAP = 14;
const WORD_GLYPH = 0.6;
const MIN_WORD_FONT = 12;
const MAX_WORD_FONT = 22;
const NUMBER_FONT = 30;

export interface WordFit {
  /** The text with an explicit line break when it is split. */
  text: string;
  fontSize: number;
  lines: number;
}

/** Fits a word into a cell: shrinks it, then splits it over two lines (with a hyphen if needed). */
export function fitWord(word: string, inner: number): WordFit {
  const fits = (length: number, size: number): boolean => length * size * WORD_GLYPH <= inner;
  const single = Math.min(MAX_WORD_FONT, Math.floor(inner / (word.length * WORD_GLYPH)));
  if (single >= 14 || (single >= MIN_WORD_FONT && !word.includes(' ') && word.length <= 8)) {
    return { text: word, fontSize: Math.max(MIN_WORD_FONT, single), lines: 1 };
  }
  let first: string;
  let second: string;
  const spaces = word.split('').flatMap((c, i) => (c === ' ' ? [i] : []));
  const middle = word.length / 2;
  const space = spaces.sort((a, b) => Math.abs(a - middle) - Math.abs(b - middle))[0];
  if (space !== undefined) {
    first = word.slice(0, space);
    second = word.slice(space + 1);
  } else {
    const cut = Math.ceil(word.length / 2);
    first = `${word.slice(0, cut)}-`;
    second = word.slice(cut);
  }
  const longest = Math.max(first.length, second.length);
  let fontSize = MAX_WORD_FONT;
  while (fontSize > MIN_WORD_FONT && !fits(longest, fontSize)) fontSize -= 1;
  return { text: `${first}\n${second}`, fontSize, lines: 2 };
}

export interface BingoGeometry {
  cell: number;
  left: number;
  cardWidth: number;
  cardHeight: number;
}

export function bingoGeometry(context: LayoutContext): BingoGeometry {
  const cell = Math.floor((context.width - THICK_LINE) / 5);
  const cardWidth = cell * 5;
  return {
    cell,
    left: Math.floor((context.width - cardWidth) / 2),
    cardWidth,
    cardHeight: HEADER_HEIGHT + cell * 5,
  };
}

function starElement(context: LayoutContext, x: number, y: number, size: number): ShapeElement {
  return {
    rotation: 0,
    locked: false,
    hidden: false,
    type: 'shape',
    shape: 'star',
    id: context.newId(),
    name: 'Free space',
    x,
    y,
    width: size,
    height: size,
    fill: 'black',
    stroke: null,
    strokeWidth: 0,
    cornerRadius: 0,
    dashed: false,
  };
}

function cardBlock(context: LayoutContext, card: BingoCard, words: boolean): Block {
  const g = bingoGeometry(context);
  const top = THICK_LINE / 2;
  const left = g.left;
  const elements: DocElement[] = [];
  // Header: black bar with white B I N G O.
  elements.push(
    rectElement(context, {
      x: left,
      y: top,
      width: g.cardWidth,
      height: HEADER_HEIGHT,
      fill: 'black',
      stroke: null,
      name: 'Header',
    }),
  );
  BINGO_LETTERS.forEach((letter, column) => {
    elements.push(
      textElement(context, {
        x: left + column * g.cell,
        y: top + (HEADER_HEIGHT - 32) / 2,
        width: g.cell,
        text: letter,
        fontSize: 32,
        fontFamily: FONT_DISPLAY,
        fontStyle: 'bold',
        fill: 'white',
        align: 'center',
        lineHeight: 1,
        name: 'Header letter',
      }),
    );
  });
  const gridTop = top + HEADER_HEIGHT;
  const inner = [1, 2, 3, 4].map((i) => i * g.cell);
  elements.push(
    linesSymbol(context, {
      x: left,
      y: gridTop,
      width: g.cardWidth,
      height: 5 * g.cell,
      verticals: inner,
      horizontals: inner,
      strokeWidth: 2,
      name: 'Card lines',
    }),
  );
  elements.push(
    rectElement(context, {
      x: left,
      y: top,
      width: g.cardWidth,
      height: HEADER_HEIGHT + 5 * g.cell,
      stroke: 'black',
      strokeWidth: THICK_LINE,
      name: 'Card border',
    }),
  );
  card.forEach((value, index) => {
    const x = left + (index % 5) * g.cell;
    const y = gridTop + Math.floor(index / 5) * g.cell;
    if (value === null) {
      const size = Math.round(g.cell * 0.6);
      elements.push(starElement(context, x + (g.cell - size) / 2, y + (g.cell - size) / 2, size));
      return;
    }
    if (!words) {
      elements.push(
        textElement(context, {
          x,
          y: y + (g.cell - NUMBER_FONT) / 2,
          width: g.cell,
          text: value,
          fontSize: NUMBER_FONT,
          fontFamily: FONT_DISPLAY,
          fontStyle: 'bold',
          align: 'center',
          lineHeight: 1,
          name: 'Bingo number',
        }),
      );
      return;
    }
    const fit = fitWord(value, g.cell - 6);
    const textHeight = fit.fontSize * (fit.lines === 1 ? 1 : 1.1) * fit.lines;
    elements.push(
      textElement(context, {
        x: x + 3,
        y: y + (g.cell - textHeight) / 2,
        width: g.cell - 6,
        text: fit.text,
        fontSize: fit.fontSize,
        fontFamily: FONT_DISPLAY,
        fontStyle: 'bold',
        align: 'center',
        lineHeight: fit.lines === 1 ? 1 : 1.1,
        name: 'Bingo word',
      }),
    );
  });
  return { elements, height: g.cardHeight + THICK_LINE };
}

function tearLine(context: LayoutContext): Block {
  return {
    elements: [
      lineElement(context, {
        x1: 0,
        y1: CARD_GAP,
        x2: context.width,
        y2: CARD_GAP,
        strokeWidth: 2,
        dashed: true,
        name: 'Tear line',
      }),
    ],
    height: CARD_GAP * 2,
  };
}

const NUMBERS_PER_LINE = 9;

function callListBlock(
  context: LayoutContext,
  callList: readonly string[],
  words: boolean,
  heading: string,
): Block {
  const headingSize = 22;
  const blocks: Block[] = [
    {
      elements: [
        textElement(context, {
          x: 0,
          y: 0,
          width: context.width,
          text: heading,
          fontSize: headingSize,
          fontFamily: FONT_DISPLAY,
          fontStyle: 'bold',
          align: 'center',
          lineHeight: 1,
          name: 'Call list heading',
        }),
      ],
      height: headingSize,
    },
  ];
  if (words) {
    const size = 18;
    const text = callList.join('  ·  ');
    const perLine = Math.max(1, Math.floor(context.width / (size * 0.6)));
    // Wrapping is the editor's; estimate its line count generously.
    const lines = Math.ceil(text.length / (perLine * 0.85)) + 1;
    blocks.push({
      elements: [
        textElement(context, {
          x: 0,
          y: 0,
          width: context.width,
          text,
          fontSize: size,
          fontFamily: FONT_BODY,
          fontStyle: 'bold',
          lineHeight: 1.4,
          name: 'Call list',
        }),
      ],
      height: Math.ceil(lines * size * 1.4),
    });
  } else {
    const size = 16;
    const rows: string[] = [];
    for (let i = 0; i < callList.length; i += NUMBERS_PER_LINE) {
      rows.push(
        callList
          .slice(i, i + NUMBERS_PER_LINE)
          .map((n) => n.padStart(2, ' '))
          .join('  '),
      );
    }
    blocks.push({
      elements: [
        textElement(context, {
          x: 0,
          y: 0,
          width: context.width,
          text: rows.join('\n'),
          fontSize: size,
          fontFamily: FONT_MONO,
          fontStyle: 'bold',
          align: 'center',
          lineHeight: 1.5,
          name: 'Call list',
        }),
      ],
      height: Math.ceil(rows.length * size * 1.5),
    });
  }
  return stackBlocks(blocks, 10);
}

export function bingoPuzzleBlock(
  context: LayoutContext,
  cards: readonly BingoCard[],
  words: boolean,
  callList: readonly string[] | null,
  callHeading: string,
): Block {
  const blocks: Block[] = [];
  cards.forEach((card, index) => {
    if (index > 0) blocks.push(tearLine(context));
    blocks.push(cardBlock(context, card, words));
  });
  if (callList !== null) {
    blocks.push(tearLine(context));
    blocks.push(callListBlock(context, callList, words, callHeading));
  }
  return stackBlocks(blocks, 0);
}
