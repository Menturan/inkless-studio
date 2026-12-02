import { randomInt, shuffle } from '../random';
import type { Random } from '../types';
import { countSolutions, solvableBySingles, type Grid } from './solver';

export const SUDOKU_LEVELS = ['easy', 'medium', 'hard', 'expert'] as const;
export type SudokuLevel = (typeof SUDOKU_LEVELS)[number];

/** Allowed number of given digits per level (inclusive). */
export const CLUE_RANGE: Record<SudokuLevel, { min: number; max: number }> = {
  easy: { min: 36, max: 40 },
  medium: { min: 30, max: 35 },
  hard: { min: 26, max: 29 },
  expert: { min: 22, max: 25 },
};

export interface SudokuPuzzle {
  /** 81 digits, 0 = empty. */
  givens: number[];
  /** 81 digits. */
  solution: number[];
}

const CELLS = 81;
const MAX_ATTEMPTS = 40;

function solvedGrid(random: Random): number[] {
  const solution: number[] = [];
  countSolutions(new Array<number>(CELLS).fill(0), 1, { random, first: solution });
  return solution;
}

/**
 * Removes digits in random order while the puzzle keeps exactly one solution, until `target`
 * givens are left or no digit can go. Easy puzzles must also stay solvable with singles only.
 */
function dig(solution: Grid, random: Random, target: number, singlesOnly: boolean): number[] {
  const givens = [...solution];
  let clues = CELLS;
  for (const cell of shuffle(
    random,
    Array.from({ length: CELLS }, (_, i) => i),
  )) {
    if (clues <= target) break;
    const digit = givens[cell] ?? 0;
    givens[cell] = 0;
    const keeps = singlesOnly ? solvableBySingles(givens) : countSolutions(givens, 2) === 1;
    if (keeps) clues--;
    else givens[cell] = digit;
  }
  return givens;
}

export function countClues(givens: Grid): number {
  return givens.filter((digit) => digit !== 0).length;
}

/** A sudoku with a unique solution and a clue count in the level's range. */
export function generateSudoku(level: SudokuLevel, random: Random): SudokuPuzzle {
  const range = CLUE_RANGE[level];
  let best: SudokuPuzzle | null = null;
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    const solution = solvedGrid(random);
    const target = randomInt(random, range.min, range.max);
    const givens = dig(solution, random, target, level === 'easy');
    const clues = countClues(givens);
    const puzzle = { givens, solution };
    if (clues >= range.min && clues <= range.max) {
      // Harder levels should not fall to singles alone when a retry can avoid it.
      if ((level === 'hard' || level === 'expert') && solvableBySingles(givens) && attempt < 10) {
        best = puzzle;
        continue;
      }
      return puzzle;
    }
    if (
      best === null ||
      Math.abs(clues - range.max) < Math.abs(countClues(best.givens) - range.max)
    ) {
      best = puzzle;
    }
  }
  if (best === null) throw new Error('Sudoku generation failed');
  return best;
}
