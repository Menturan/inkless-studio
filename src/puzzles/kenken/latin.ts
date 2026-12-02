import { shuffle } from '../random';
import type { Random } from '../types';

/** A square grid, row by row; digits 1 to n, 0 = empty. */
export type LatinGrid = number[];

export interface LatinSearch {
  n: number;
  /**
   * May `value` stand in cell `index`? Cells before `index` hold their digits, `grid[index]` is
   * already `value`, and later cells are 0. Row and column uniqueness is checked by the search.
   */
  allows: (grid: readonly number[], index: number, value: number) => boolean;
  /** Stop after this many solutions. */
  limit: number;
  /** Tries digits in random order (a random first solution); ascending without it. */
  random?: Random;
}

/** Latin squares (every digit once per row and column) that pass `allows`, found cell by cell. */
export function searchLatin(search: LatinSearch): LatinGrid[] {
  const { n, allows, limit, random } = search;
  const grid = new Array<number>(n * n).fill(0);
  const rows = new Array<number>(n).fill(0);
  const cols = new Array<number>(n).fill(0);
  const digits = Array.from({ length: n }, (_, i) => i + 1);
  const found: LatinGrid[] = [];

  const visit = (index: number): boolean => {
    if (index === n * n) {
      found.push([...grid]);
      return found.length >= limit;
    }
    const row = Math.floor(index / n);
    const col = index % n;
    for (const value of random ? shuffle(random, digits) : digits) {
      const bit = 1 << value;
      if (((rows[row] ?? 0) & bit) !== 0 || ((cols[col] ?? 0) & bit) !== 0) continue;
      grid[index] = value;
      if (allows(grid, index, value)) {
        rows[row] = (rows[row] ?? 0) | bit;
        cols[col] = (cols[col] ?? 0) | bit;
        const stop = visit(index + 1);
        rows[row] = (rows[row] ?? 0) & ~bit;
        cols[col] = (cols[col] ?? 0) & ~bit;
        if (stop) {
          grid[index] = 0;
          return true;
        }
      }
      grid[index] = 0;
    }
    return false;
  };
  visit(0);
  return found;
}

/** A random Latin square of side n. */
export function randomLatinSquare(n: number, random: Random): LatinGrid {
  const [square] = searchLatin({ n, allows: () => true, limit: 1, random });
  if (square === undefined) throw new Error('No Latin square');
  return square;
}

/** The first index where two grids differ, or -1. */
export function firstDifference(a: readonly number[], b: readonly number[]): number {
  return a.findIndex((value, index) => value !== b[index]);
}
