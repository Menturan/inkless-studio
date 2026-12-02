import type { DocElement } from '../../document/schema';
import { FONT_BODY, FONT_DISPLAY, THICK_LINE, cellText, squareGrid } from '../layoutKit';
import type { Block, LayoutContext } from '../types';
import type { SkyscrapersPuzzle } from './generate';

/** Room for a clue outside the grid: 24-dot digits plus air. */
const MARGIN = 34;
const CLUE_FONT = 24;

interface Geometry {
  n: number;
  cell: number;
  left: number;
  top: number;
  height: number;
}

function geometry(context: LayoutContext, n: number): Geometry {
  const cell = Math.floor((context.width - 2 * MARGIN - THICK_LINE) / n);
  const side = cell * n;
  return {
    n,
    cell,
    left: Math.floor((context.width - side) / 2),
    top: MARGIN,
    height: 2 * MARGIN + side,
  };
}

function block(context: LayoutContext, puzzle: SkyscrapersPuzzle, showSolution: boolean): Block {
  const g = geometry(context, puzzle.size);
  const elements: DocElement[] = squareGrid(context, {
    x: g.left,
    y: g.top,
    columns: g.n,
    rows: g.n,
    cell: g.cell,
  });
  const clue = (x: number, y: number, value: number): void => {
    if (value === 0) return;
    elements.push(
      cellText(context, {
        x,
        y,
        cellWidth: g.cell,
        cellHeight: MARGIN,
        text: String(value),
        fontSize: CLUE_FONT,
        fontFamily: FONT_DISPLAY,
      }),
    );
  };
  const side = g.cell * g.n;
  for (let k = 0; k < g.n; k++) {
    const x = g.left + k * g.cell;
    const y = g.top + k * g.cell;
    clue(x, 0, puzzle.clues.top[k] ?? 0);
    clue(x, g.top + side, puzzle.clues.bottom[k] ?? 0);
    // Side clues sit in a box one cell wide and one margin high, centred on the row.
    for (const [value, boxX] of [
      [puzzle.clues.left[k] ?? 0, g.left - MARGIN],
      [puzzle.clues.right[k] ?? 0, g.left + side],
    ] as const) {
      if (value === 0) continue;
      elements.push(
        cellText(context, {
          x: boxX,
          y,
          cellWidth: MARGIN,
          cellHeight: g.cell,
          text: String(value),
          fontSize: CLUE_FONT,
          fontFamily: FONT_DISPLAY,
        }),
      );
    }
  }
  const digitFont = Math.round(g.cell * 0.6);
  puzzle.solution.forEach((digit, index) => {
    const given = (puzzle.givens[index] ?? 0) !== 0;
    if (!given && !showSolution) return;
    elements.push(
      cellText(context, {
        x: g.left + (index % g.n) * g.cell,
        y: g.top + Math.floor(index / g.n) * g.cell,
        cellWidth: g.cell,
        cellHeight: g.cell,
        text: String(digit),
        fontSize: digitFont,
        fontFamily: given ? FONT_DISPLAY : FONT_BODY,
        fontStyle: given ? 'bold' : 'normal',
      }),
    );
  });
  return { elements, height: g.height };
}

export function skyscrapersPuzzleBlock(context: LayoutContext, puzzle: SkyscrapersPuzzle): Block {
  return block(context, puzzle, false);
}

/** Every height; given digits stay bold. */
export function skyscrapersAnswersBlock(context: LayoutContext, puzzle: SkyscrapersPuzzle): Block {
  return block(context, puzzle, true);
}
