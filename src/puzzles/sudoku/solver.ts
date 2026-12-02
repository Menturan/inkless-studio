import { shuffle } from '../random';
import type { Random } from '../types';

/** Sudoku solving on a flat grid of 81 digits (0 = empty): a solution counter and a singles grader. */

export type Grid = readonly number[];

const SIZE = 9;
const CELLS = 81;
const ALL = 0x3fe; // bits 1..9

const ROW = Array.from({ length: CELLS }, (_, i) => Math.floor(i / SIZE));
const COLUMN = Array.from({ length: CELLS }, (_, i) => i % SIZE);
const BOX = Array.from(
  { length: CELLS },
  (_, i) => Math.floor((ROW[i] ?? 0) / 3) * 3 + Math.floor((COLUMN[i] ?? 0) / 3),
);

function popcount(mask: number): number {
  let count = 0;
  for (let m = mask; m !== 0; m &= m - 1) count++;
  return count;
}

interface Masks {
  rows: number[];
  columns: number[];
  boxes: number[];
}

function masksOf(grid: Grid): Masks | null {
  const masks: Masks = {
    rows: new Array<number>(SIZE).fill(0),
    columns: new Array<number>(SIZE).fill(0),
    boxes: new Array<number>(SIZE).fill(0),
  };
  for (let i = 0; i < CELLS; i++) {
    const digit = grid[i] ?? 0;
    if (digit === 0) continue;
    const bit = 1 << digit;
    const r = ROW[i] ?? 0;
    const c = COLUMN[i] ?? 0;
    const b = BOX[i] ?? 0;
    if (((masks.rows[r] ?? 0) | (masks.columns[c] ?? 0) | (masks.boxes[b] ?? 0)) & bit) return null;
    masks.rows[r] = (masks.rows[r] ?? 0) | bit;
    masks.columns[c] = (masks.columns[c] ?? 0) | bit;
    masks.boxes[b] = (masks.boxes[b] ?? 0) | bit;
  }
  return masks;
}

function candidates(masks: Masks, cell: number): number {
  return (
    ALL &
    ~(
      (masks.rows[ROW[cell] ?? 0] ?? 0) |
      (masks.columns[COLUMN[cell] ?? 0] ?? 0) |
      (masks.boxes[BOX[cell] ?? 0] ?? 0)
    )
  );
}

function place(masks: Masks, cell: number, digit: number, on: boolean): void {
  const bit = 1 << digit;
  const r = ROW[cell] ?? 0;
  const c = COLUMN[cell] ?? 0;
  const b = BOX[cell] ?? 0;
  if (on) {
    masks.rows[r] = (masks.rows[r] ?? 0) | bit;
    masks.columns[c] = (masks.columns[c] ?? 0) | bit;
    masks.boxes[b] = (masks.boxes[b] ?? 0) | bit;
  } else {
    masks.rows[r] = (masks.rows[r] ?? 0) & ~bit;
    masks.columns[c] = (masks.columns[c] ?? 0) & ~bit;
    masks.boxes[b] = (masks.boxes[b] ?? 0) & ~bit;
  }
}

export interface SolveOptions {
  /** Tries the digits of each cell in random order (to make random solved grids). */
  random?: Random;
  /** Receives the first solution found. */
  first?: number[];
}

const DIGITS = [1, 2, 3, 4, 5, 6, 7, 8, 9];

/** Counts solutions up to `limit` (backtracking, fewest candidates first). */
export function countSolutions(grid: Grid, limit: number, options: SolveOptions = {}): number {
  const masks = masksOf(grid);
  if (masks === null) return 0;
  const work = [...grid];
  let count = 0;
  const search = (): void => {
    let best = -1;
    let bestMask = 0;
    let bestCount = 10;
    for (let i = 0; i < CELLS; i++) {
      if (work[i] !== 0) continue;
      const mask = candidates(masks, i);
      const n = popcount(mask);
      if (n < bestCount) {
        best = i;
        bestMask = mask;
        bestCount = n;
        if (n <= 1) break;
      }
    }
    if (best === -1) {
      count++;
      if (count === 1 && options.first !== undefined) options.first.splice(0, CELLS, ...work);
      return;
    }
    const order = options.random === undefined ? DIGITS : shuffle(options.random, DIGITS);
    for (const digit of order) {
      if (count >= limit) break;
      if ((bestMask & (1 << digit)) === 0) continue;
      work[best] = digit;
      place(masks, best, digit, true);
      search();
      place(masks, best, digit, false);
      work[best] = 0;
    }
  };
  search();
  return count;
}

/** True when naked and hidden singles alone solve the puzzle. */
export function solvableBySingles(grid: Grid): boolean {
  const masks = masksOf(grid);
  if (masks === null) return false;
  const work = [...grid];
  const units: number[][] = [];
  for (let u = 0; u < SIZE; u++) {
    units.push(
      Array.from({ length: SIZE }, (_, k) => u * SIZE + k),
      Array.from({ length: SIZE }, (_, k) => k * SIZE + u),
      Array.from(
        { length: SIZE },
        (_, k) => (Math.floor(u / 3) * 3 + Math.floor(k / 3)) * SIZE + (u % 3) * 3 + (k % 3),
      ),
    );
  }
  let progress = true;
  while (progress) {
    progress = false;
    for (let i = 0; i < CELLS; i++) {
      if (work[i] !== 0) continue;
      const mask = candidates(masks, i);
      if (popcount(mask) === 1) {
        const digit = 31 - Math.clz32(mask);
        work[i] = digit;
        place(masks, i, digit, true);
        progress = true;
      }
    }
    for (const unit of units) {
      for (let digit = 1; digit <= SIZE; digit++) {
        let spot = -1;
        let spots = 0;
        let present = false;
        for (const cell of unit) {
          if (work[cell] === digit) present = true;
          else if (work[cell] === 0 && (candidates(masks, cell) & (1 << digit)) !== 0) {
            spot = cell;
            spots++;
          }
        }
        if (!present && spots === 1) {
          work[spot] = digit;
          place(masks, spot, digit, true);
          progress = true;
        }
      }
    }
  }
  return work.every((digit) => digit !== 0);
}
