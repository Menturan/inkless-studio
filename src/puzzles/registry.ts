import type { AnyPuzzle } from './types';
import { crossword } from './crossword/definition';
import { sudoku } from './sudoku/definition';
import { wordScramble } from './word-scramble/definition';
import { wordSearch } from './word-search/definition';

/** Every puzzle kind, in `PUZZLE_KINDS` order (the architect adds the others). */
export const PUZZLES: readonly AnyPuzzle[] = [sudoku, crossword, wordSearch, wordScramble];

export function puzzleByKind(kind: string): AnyPuzzle | undefined {
  return PUZZLES.find((puzzle) => puzzle.kind === kind);
}
