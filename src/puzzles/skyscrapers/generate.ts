import { shuffle } from '../random';
import type { Random } from '../types';
import { firstDifference, randomLatinSquare } from '../kenken/latin';

export const SKYSCRAPER_SIZES = [4, 5, 6] as const;
export type SkyscraperSize = (typeof SKYSCRAPER_SIZES)[number];
export const SKYSCRAPER_LEVELS = ['easy', 'hard'] as const;
export type SkyscraperLevel = (typeof SKYSCRAPER_LEVELS)[number];

/** How many buildings are visible from each edge cell; 0 = no clue. */
export interface EdgeClues {
  top: number[];
  bottom: number[];
  left: number[];
  right: number[];
}

export interface SkyscrapersPuzzle {
  size: SkyscraperSize;
  /** n × n heights, row-major. */
  solution: number[];
  clues: EdgeClues;
  /** n × n, 0 = not given. */
  givens: number[];
}

/** Buildings seen along a line, looking from its start. */
export function visibleCount(heights: readonly number[]): number {
  let tallest = 0;
  let seen = 0;
  for (const height of heights) {
    if (height > tallest) {
      tallest = height;
      seen++;
    }
  }
  return seen;
}

function lineAt(grid: readonly number[], n: number, vertical: boolean, k: number): number[] {
  return Array.from({ length: n }, (_, i) => grid[vertical ? i * n + k : k * n + i] ?? 0);
}

export function cluesOf(grid: readonly number[], n: number): EdgeClues {
  const clues: EdgeClues = { top: [], bottom: [], left: [], right: [] };
  for (let k = 0; k < n; k++) {
    const column = lineAt(grid, n, true, k);
    const row = lineAt(grid, n, false, k);
    clues.top.push(visibleCount(column));
    clues.bottom.push(visibleCount([...column].reverse()));
    clues.left.push(visibleCount(row));
    clues.right.push(visibleCount([...row].reverse()));
  }
  return clues;
}

const permutationCache = new Map<number, number[][]>();

function permutationsOf(n: number): number[][] {
  const cached = permutationCache.get(n);
  if (cached !== undefined) return cached;
  const result: number[][] = [];
  const build = (prefix: number[], unused: number[]): void => {
    if (unused.length === 0) {
      result.push(prefix);
      return;
    }
    unused.forEach((value, i) => {
      build([...prefix, value], [...unused.slice(0, i), ...unused.slice(i + 1)]);
    });
  };
  build(
    [],
    Array.from({ length: n }, (_, i) => i + 1),
  );
  permutationCache.set(n, result);
  return result;
}

/** The permutations of 1..n that fit a line's two clues and its given heights. */
function fittingLines(n: number, start: number, end: number, given: readonly number[]): number[][] {
  return permutationsOf(n).filter(
    (line) =>
      (start === 0 || visibleCount(line) === start) &&
      (end === 0 || visibleCount([...line].reverse()) === end) &&
      line.every((value, i) => given[i] === 0 || given[i] === value),
  );
}

/** Per column, per row, per height: the bit set of the column's options with that height there. */
function optionMasks(options: readonly number[][], n: number): Uint32Array[][] {
  const words = Math.ceil(options.length / 32);
  return Array.from({ length: n }, (_, row) =>
    Array.from({ length: n + 1 }, (_, height) => {
      const mask = new Uint32Array(words);
      options.forEach((line, index) => {
        if (line[row] === height) mask[index >> 5] = (mask[index >> 5] ?? 0) | (1 << (index & 31));
      });
      return mask;
    }),
  );
}

/** AND of two bit sets; null when the result is empty. */
function intersect(a: Uint32Array, b: Uint32Array): Uint32Array | null {
  const result = new Uint32Array(a.length);
  let any = 0;
  for (let i = 0; i < a.length; i++) {
    const word = (a[i] ?? 0) & (b[i] ?? 0);
    result[i] = word;
    any |= word;
  }
  return any === 0 ? null : result;
}

function intersects(a: Uint32Array, b: Uint32Array): boolean {
  for (let i = 0; i < a.length; i++) if (((a[i] ?? 0) & (b[i] ?? 0)) !== 0) return true;
  return false;
}

/**
 * Up to `limit` solutions of the clues and given heights. Rows are tried as whole permutations
 * that fit their clues; every column keeps the bit set of its own permutations that still agree
 * with the rows chosen so far. Each step takes the row with the fewest options left and drops the
 * options of the other rows that no column permutation can follow.
 */
export function solveSkyscrapers(
  n: number,
  clues: EdgeClues,
  givens: readonly number[],
  limit: number,
): number[][] {
  const lineOf = (vertical: boolean, k: number): number[] =>
    Array.from({ length: n }, (_, i) => givens[vertical ? i * n + k : k * n + i] ?? 0);
  const rowOptions = Array.from({ length: n }, (_, r) =>
    fittingLines(n, clues.left[r] ?? 0, clues.right[r] ?? 0, lineOf(false, r)),
  );
  const columnOptions = Array.from({ length: n }, (_, c) =>
    fittingLines(n, clues.top[c] ?? 0, clues.bottom[c] ?? 0, lineOf(true, c)),
  );
  const masks = columnOptions.map((options) => optionMasks(options, n));
  const everything = columnOptions.map((options) => {
    const bits = new Uint32Array(Math.ceil(options.length / 32));
    for (let i = 0; i < options.length; i++) bits[i >> 5] = (bits[i >> 5] ?? 0) | (1 << (i & 31));
    return bits;
  });
  const follows = (
    alive: readonly Uint32Array[],
    row: number,
    option: readonly number[],
  ): boolean =>
    alive.every((bits, c) => {
      const mask = masks[c]?.[row]?.[option[c] ?? 0];
      return mask !== undefined && intersects(bits, mask);
    });

  const found: number[][] = [];
  const chosen = new Array<number[]>(n);
  const visit = (
    alive: readonly Uint32Array[],
    options: readonly (readonly (readonly number[])[] | null)[],
  ): boolean => {
    let row = -1;
    options.forEach((list, r) => {
      if (list !== null && (row < 0 || list.length < (options[row]?.length ?? 0))) row = r;
    });
    if (row < 0) {
      found.push(chosen.flat());
      return found.length >= limit;
    }
    for (const option of options[row] ?? []) {
      const next: Uint32Array[] = [];
      for (let c = 0; c < n; c++) {
        const mask = masks[c]?.[row]?.[option[c] ?? 0];
        const bits = alive[c];
        const merged = mask === undefined || bits === undefined ? null : intersect(bits, mask);
        if (merged === null) break;
        next.push(merged);
      }
      if (next.length < n) continue;
      const rest: (readonly (readonly number[])[] | null)[] = [];
      for (const [r, list] of options.entries()) {
        if (list === null || r === row) {
          rest.push(null);
          continue;
        }
        const kept = list.filter((candidate) => follows(next, r, candidate));
        if (kept.length === 0) break;
        rest.push(kept);
      }
      if (rest.length < n) continue;
      chosen[row] = [...option];
      if (visit(next, rest)) return true;
    }
    return false;
  };
  visit(everything, rowOptions);
  return found;
}

function isUnique(n: number, clues: EdgeClues, givens: readonly number[]): boolean {
  return solveSkyscrapers(n, clues, givens, 2).length === 1;
}

type Side = keyof EdgeClues;
const SIDES: readonly Side[] = ['top', 'bottom', 'left', 'right'];

function allClueSlots(n: number): { side: Side; k: number }[] {
  return SIDES.flatMap((side) => Array.from({ length: n }, (_, k) => ({ side, k })));
}

/** Hard puzzles are cut down to about this many clues per row of the grid (2n in all). */
const HARD_CLUES = 2;

/** Largest share of clues easy puzzles may lose. */
const EASY_CLUE_LOSS = 0.25;

/**
 * Hard: no given heights, clues removed one by one in random order while the solution stays
 * unique, so as few remain as that order allows. Easy: nearly all clues, plus given heights only
 * where the full clue set leaves two solutions.
 */
export function generateSkyscrapers(
  size: SkyscraperSize,
  level: SkyscraperLevel,
  random: Random,
): SkyscrapersPuzzle {
  for (;;) {
    const solution = randomLatinSquare(size, random);
    const clues = cluesOf(solution, size);
    const givens = new Array<number>(size * size).fill(0);
    if (level === 'hard') {
      if (!isUnique(size, clues, givens)) continue;
    } else {
      for (let guard = 0; guard < size * size; guard++) {
        const [first, second] = solveSkyscrapers(size, clues, givens, 2);
        if (first === undefined || second === undefined) break;
        const cell = firstDifference(first, second);
        givens[cell] = solution[cell] ?? 0;
      }
    }
    const slots = allClueSlots(size);
    const allowedLoss =
      level === 'easy'
        ? Math.floor(slots.length * EASY_CLUE_LOSS)
        : slots.length - HARD_CLUES * size;
    let lost = 0;
    for (const { side, k } of shuffle(random, slots)) {
      if (lost >= allowedLoss) break;
      const value = clues[side][k] ?? 0;
      clues[side][k] = 0;
      if (isUnique(size, clues, givens)) lost++;
      else clues[side][k] = value;
    }
    return { size, solution, clues, givens };
  }
}
