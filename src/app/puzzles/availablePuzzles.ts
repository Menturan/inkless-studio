import { PUZZLES, puzzleByKind } from '../../puzzles/registry';
import type { AnyPuzzle, PuzzleGroup } from '../../puzzles/types';
import { puzzleUi } from './panels';
import type { PuzzleUi } from './panels/types';

export const GROUP_NAMES: Record<PuzzleGroup, string> = {
  classic: 'Classic',
  logic: 'Logic',
  kids: 'Kids',
  'two-players': 'Two players',
};

export interface AvailablePuzzle {
  puzzle: AnyPuzzle;
  ui: PuzzleUi;
}

/** Kinds that are both registered and have a screen, in registry order. */
export function availablePuzzles(): AvailablePuzzle[] {
  return PUZZLES.flatMap((puzzle) => {
    const ui = puzzleUi(puzzle.kind);
    return ui === undefined ? [] : [{ puzzle, ui }];
  });
}

/** One kind with its screen, or undefined when it is unknown or has no screen yet. */
export function availablePuzzle(kind: string): AvailablePuzzle | undefined {
  const puzzle = puzzleByKind(kind);
  const ui = puzzleUi(kind);
  return puzzle === undefined || ui === undefined ? undefined : { puzzle, ui };
}
