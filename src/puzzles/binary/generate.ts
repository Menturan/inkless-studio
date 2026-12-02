import { shuffle } from '../random';
import type { Random } from '../types';
import { EMPTY, isProvenUnique, randomSolution, solvedByRules, type BinaryGrid } from './solver';

export const BINARY_SIZES = [6, 8, 10] as const;
export type BinarySize = (typeof BINARY_SIZES)[number];
export const BINARY_LEVELS = ['easy', 'hard'] as const;
export type BinaryLevel = (typeof BINARY_LEVELS)[number];

/** Search nodes a hard puzzle may need to prove uniqueness; keeps generation fast. */
const SEARCH_BUDGET = 40;

export interface BinaryPuzzle {
  size: BinarySize;
  /** `size²` cells, -1 = empty. */
  givens: number[];
  /** `size²` cells of 0 or 1. */
  solution: number[];
}

/**
 * A puzzle with exactly one solution. Digits are removed in random order while the puzzle stays
 * unique; easy puzzles must also fall to the rules alone (no guessing), hard ones may need
 * longer chains, so they keep fewer digits.
 */
export function generateBinary(size: BinarySize, level: BinaryLevel, random: Random): BinaryPuzzle {
  const solution = randomSolution(new Array<number>(size * size).fill(EMPTY), size, random);
  if (solution === null) throw new Error('Binary generation failed');
  const givens: BinaryGrid = [...solution];
  for (const cell of shuffle(
    random,
    Array.from({ length: size * size }, (_, i) => i),
  )) {
    const digit = givens[cell] ?? EMPTY;
    givens[cell] = EMPTY;
    const keeps =
      solvedByRules(givens, size) ||
      (level === 'hard' && isProvenUnique(givens, size, SEARCH_BUDGET));
    if (!keeps) givens[cell] = digit;
  }
  return { size, givens, solution };
}
