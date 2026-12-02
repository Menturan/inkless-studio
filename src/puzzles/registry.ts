import { dotToDot } from './dot-to-dot/definition';
import { secretCode } from './secret-code/definition';
import { mathSheet } from './math-sheet/definition';
import { bingo } from './bingo/definition';
import { ticTacToe } from './tic-tac-toe/definition';
import { dotsAndBoxes } from './dots-and-boxes/definition';
import { battleship } from './battleship/definition';
import type { AnyPuzzle } from './types';
import { binary } from './binary/definition';
import { crossword } from './crossword/definition';
import { maze } from './maze/definition';
import { slitherlink } from './slitherlink/definition';
import { starBattle } from './star-battle/definition';
import { sudoku } from './sudoku/definition';
import { wordScramble } from './word-scramble/definition';
import { wordSearch } from './word-search/definition';

/** Every puzzle kind, in `PUZZLE_KINDS` order (the architect adds the others). */
export const PUZZLES: readonly AnyPuzzle[] = [
  sudoku,
  crossword,
  wordSearch,
  maze,
  binary,
  slitherlink,
  starBattle,
  dotToDot,
  secretCode,
  mathSheet,
  wordScramble,
  bingo,
  ticTacToe,
  dotsAndBoxes,
  battleship,
];

export function puzzleByKind(kind: string): AnyPuzzle | undefined {
  return PUZZLES.find((puzzle) => puzzle.kind === kind);
}
