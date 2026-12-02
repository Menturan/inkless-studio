import { shuffle } from '../random';
import type { Random } from '../types';
import { firstDifference, randomLatinSquare } from '../kenken/latin';

export const FUTOSHIKI_SIZES = [4, 5, 6] as const;
export type FutoshikiSize = (typeof FUTOSHIKI_SIZES)[number];
export const FUTOSHIKI_LEVELS = ['easy', 'medium', 'hard'] as const;
export type FutoshikiLevel = (typeof FUTOSHIKI_LEVELS)[number];

/** `small` and `large` are neighbouring cells (right or below); the digit in `small` is lower. */
export interface Inequality {
  small: number;
  large: number;
}

export interface FutoshikiPuzzle {
  size: FutoshikiSize;
  /** n × n digits, row-major. */
  solution: number[];
  /** n × n, 0 = not given. */
  givens: number[];
  inequalities: Inequality[];
}

/** Every pair of neighbouring cells with its order in the solution. */
function allInequalities(solution: readonly number[], n: number): Inequality[] {
  const result: Inequality[] = [];
  const add = (a: number, b: number): void => {
    result.push(
      (solution[a] ?? 0) < (solution[b] ?? 0) ? { small: a, large: b } : { small: b, large: a },
    );
  };
  for (let row = 0; row < n; row++) {
    for (let col = 0; col < n; col++) {
      const cell = row * n + col;
      if (col < n - 1) add(cell, cell + 1);
      if (row < n - 1) add(cell, cell + n);
    }
  }
  return result;
}

const popcount = (mask: number): number => {
  let count = 0;
  for (let m = mask; m !== 0; m &= m - 1) count++;
  return count;
};
/** Highest digit still possible (bit d - 1 stands for digit d). */
const highest = (mask: number): number => 32 - Math.clz32(mask);
/** Lowest digit still possible. */
const lowest = (mask: number): number => 32 - Math.clz32(mask & -mask);

/**
 * Narrows the possible digits of every cell (bit masks) with the Latin square rules and the
 * inequalities until nothing changes. False when some cell is left without a digit.
 */
function propagate(domains: number[], n: number, inequalities: readonly Inequality[]): boolean {
  const lines: number[][] = [];
  for (let k = 0; k < n; k++) {
    lines.push(Array.from({ length: n }, (_, i) => k * n + i));
    lines.push(Array.from({ length: n }, (_, i) => i * n + k));
  }
  for (let changed = true; changed;) {
    changed = false;
    const narrow = (cell: number, mask: number): boolean => {
      const before = domains[cell] ?? 0;
      const after = before & mask;
      if (after === before) return true;
      domains[cell] = after;
      changed = true;
      return after !== 0;
    };
    for (const { small, large } of inequalities) {
      const smaller = domains[small] ?? 0;
      const larger = domains[large] ?? 0;
      if (smaller === 0 || larger === 0) return false;
      if (!narrow(small, (1 << (highest(larger) - 1)) - 1)) return false;
      if (!narrow(large, ~0 << lowest(smaller))) return false;
    }
    for (const line of lines) {
      for (const cell of line) {
        const mask = domains[cell] ?? 0;
        if (popcount(mask) !== 1) continue;
        for (const other of line) if (other !== cell && !narrow(other, ~mask)) return false;
      }
      for (let digit = 1; digit <= n; digit++) {
        const bit = 1 << (digit - 1);
        const holders = line.filter((cell) => ((domains[cell] ?? 0) & bit) !== 0);
        if (holders.length === 0) return false;
        const [only] = holders;
        if (holders.length === 1 && only !== undefined && !narrow(only, bit)) return false;
      }
    }
  }
  return true;
}

/** Up to `limit` Latin squares that match the givens and every inequality. */
export function solveFutoshiki(
  n: number,
  givens: readonly number[],
  inequalities: readonly Inequality[],
  limit: number,
): number[][] {
  const all = (1 << n) - 1;
  const start = givens.map((digit) => (digit === 0 ? all : 1 << (digit - 1)));
  const found: number[][] = [];
  const visit = (domains: number[]): boolean => {
    if (!propagate(domains, n, inequalities)) return false;
    let pick = -1;
    domains.forEach((mask, cell) => {
      const size = popcount(mask);
      if (size > 1 && (pick < 0 || size < popcount(domains[pick] ?? 0))) pick = cell;
    });
    if (pick < 0) {
      found.push(domains.map(highest));
      return found.length >= limit;
    }
    const mask = domains[pick] ?? 0;
    for (let digit = 1; digit <= n; digit++) {
      if ((mask & (1 << (digit - 1))) === 0) continue;
      const next = [...domains];
      next[pick] = 1 << (digit - 1);
      if (visit(next)) return true;
    }
    return false;
  };
  visit(start);
  return found;
}

/** What each level keeps: at most this share of the inequalities, at least this share of the cells as givens. */
const LEVEL_SHAPE: Record<FutoshikiLevel, { inequalities: number; givens: number } | null> = {
  easy: { inequalities: 0.45, givens: 0.25 },
  medium: { inequalities: 0.3, givens: 0.1 },
  hard: null,
};

function isUnique(
  n: number,
  givens: readonly number[],
  inequalities: readonly Inequality[],
): boolean {
  return solveFutoshiki(n, givens, inequalities, 2).length === 1;
}

/**
 * Starts from every inequality, adds given digits until the solution is unique, then drops
 * inequalities (and, for hard, given digits) in random order while it stays unique. Easy and
 * medium keep a share of the inequalities and top up the givens to a minimum.
 */
export function generateFutoshiki(
  size: FutoshikiSize,
  level: FutoshikiLevel,
  random: Random,
): FutoshikiPuzzle {
  const solution = randomLatinSquare(size, random);
  const givens = new Array<number>(size * size).fill(0);
  let inequalities = allInequalities(solution, size);
  for (let guard = 0; guard < size * size; guard++) {
    const [first, second] = solveFutoshiki(size, givens, inequalities, 2);
    if (first === undefined || second === undefined) break;
    const cell = firstDifference(first, second);
    givens[cell] = solution[cell] ?? 0;
  }
  const shape = LEVEL_SHAPE[level];
  const keepMost = shape === null ? 0 : Math.ceil(inequalities.length * shape.inequalities);
  for (const inequality of shuffle(random, inequalities)) {
    if (inequalities.length <= keepMost) break;
    const rest = inequalities.filter((other) => other !== inequality);
    if (isUnique(size, givens, rest)) inequalities = rest;
  }
  if (shape === null) {
    for (const cell of shuffle(
      random,
      givens.flatMap((digit, i) => (digit !== 0 ? [i] : [])),
    )) {
      const digit = givens[cell] ?? 0;
      givens[cell] = 0;
      if (!isUnique(size, givens, inequalities)) givens[cell] = digit;
    }
    // Givens that went may free more inequalities.
    for (const inequality of shuffle(random, inequalities)) {
      const rest = inequalities.filter((other) => other !== inequality);
      if (isUnique(size, givens, rest)) inequalities = rest;
    }
  } else {
    const wanted = Math.round(size * size * shape.givens);
    const empty = shuffle(
      random,
      givens.flatMap((digit, i) => (digit === 0 ? [i] : [])),
    );
    for (const cell of empty) {
      if (givens.filter((digit) => digit !== 0).length >= wanted) break;
      givens[cell] = solution[cell] ?? 0;
    }
  }
  return { size, solution, givens, inequalities };
}
