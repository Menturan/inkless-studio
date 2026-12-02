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
  wordScramble,
];

export function puzzleByKind(kind: string): AnyPuzzle | undefined {
  return PUZZLES.find((puzzle) => puzzle.kind === kind);
}
