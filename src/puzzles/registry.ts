import type { AnyPuzzle } from './types';
import { sudoku } from './sudoku/definition';

/** Every puzzle kind, in `PUZZLE_KINDS` order (the architect adds the others). */
export const PUZZLES: readonly AnyPuzzle[] = [sudoku];

export function puzzleByKind(kind: string): AnyPuzzle | undefined {
  return PUZZLES.find((puzzle) => puzzle.kind === kind);
}
