import type { DocElement } from '../../document/schema';
import {
  FONT_BODY,
  FONT_DISPLAY,
  THICK_LINE,
  cellText,
  rectElement,
  symbolPath,
} from '../layoutKit';
import type { Block, LayoutContext } from '../types';
import type { FutoshikiPuzzle } from './generate';

/** Space between cells, where the inequality signs sit. */
const GAP = 18;
const CELL_LINE = 3;
/** Symbol box and path coordinates for one sign. */
const SIGN_VIEW = 10;
const SIGN_STROKE = 1.7;
const SIGN_PATHS = {
  // Points at the smaller side: "<" has its tip on the left, "∧" on top.
  left: 'M7 1.5L2.5 5L7 8.5',
  right: 'M3 1.5L7.5 5L3 8.5',
  up: 'M1.5 7L5 2.5L8.5 7',
  down: 'M1.5 3L5 7.5L8.5 3',
} as const;

function block(context: LayoutContext, puzzle: FutoshikiPuzzle, showSolution: boolean): Block {
  const n = puzzle.size;
  const cell = Math.floor((context.width - THICK_LINE - (n - 1) * GAP) / n);
  const pitch = cell + GAP;
  const left = Math.floor((context.width - (n * cell + (n - 1) * GAP)) / 2);
  const top = THICK_LINE / 2;
  const origin = (index: number): { x: number; y: number } => ({
    x: left + (index % n) * pitch,
    y: top + Math.floor(index / n) * pitch,
  });
  const elements: DocElement[] = [];
  const digitFont = Math.round(cell * 0.6);
  puzzle.solution.forEach((digit, index) => {
    const { x, y } = origin(index);
    elements.push(
      rectElement(context, {
        x,
        y,
        width: cell,
        height: cell,
        strokeWidth: CELL_LINE,
        name: 'Cell box',
      }),
    );
    const given = (puzzle.givens[index] ?? 0) !== 0;
    if (!given && !showSolution) return;
    elements.push(
      cellText(context, {
        x,
        y,
        cellWidth: cell,
        cellHeight: cell,
        text: String(digit),
        fontSize: digitFont,
        fontFamily: given ? FONT_DISPLAY : FONT_BODY,
        fontStyle: given ? 'bold' : 'normal',
      }),
    );
  });
  for (const { small, large } of puzzle.inequalities) {
    const first = Math.min(small, large);
    const from = origin(first);
    const horizontal = Math.abs(small - large) === 1;
    const firstIsSmall = first === small;
    const direction = horizontal ? (firstIsSmall ? 'left' : 'right') : firstIsSmall ? 'up' : 'down';
    elements.push(
      symbolPath(context, {
        x: horizontal ? from.x + cell : from.x + (cell - GAP) / 2,
        y: horizontal ? from.y + (cell - GAP) / 2 : from.y + cell,
        size: GAP,
        viewBox: SIGN_VIEW,
        data: SIGN_PATHS[direction],
        strokeWidth: SIGN_STROKE,
        name: 'Inequality',
      }),
    );
  }
  return { elements, height: n * cell + (n - 1) * GAP + THICK_LINE };
}

export function futoshikiPuzzleBlock(context: LayoutContext, puzzle: FutoshikiPuzzle): Block {
  return block(context, puzzle, false);
}

/** Every digit with the signs; given digits stay bold. */
export function futoshikiAnswersBlock(context: LayoutContext, puzzle: FutoshikiPuzzle): Block {
  return block(context, puzzle, true);
}
