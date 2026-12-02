import type { Random } from '../types';

/** A cell: -1 empty, 0 or 1. Grids are row-major `n × n` arrays. */
export type BinaryGrid = number[];

export const EMPTY = -1;

function lineIndices(n: number, line: number, vertical: boolean): number[] {
  return Array.from({ length: n }, (_, k) => (vertical ? k * n + line : line * n + k));
}

interface Lines {
  rows: number[][];
  columns: number[][];
  all: number[][];
}

const LINE_CACHE = new Map<number, Lines>();

function linesOf(n: number): Lines {
  let lines = LINE_CACHE.get(n);
  if (lines === undefined) {
    const rows = Array.from({ length: n }, (_, line) => lineIndices(n, line, false));
    const columns = Array.from({ length: n }, (_, line) => lineIndices(n, line, true));
    lines = { rows, columns, all: [...rows, ...columns] };
    LINE_CACHE.set(n, lines);
  }
  return lines;
}

/** Sets a cell; false when it already holds the other value. */
function assign(grid: BinaryGrid, index: number, value: number): boolean | 'changed' {
  const current = grid[index];
  if (current === value) return true;
  if (current !== EMPTY) return false;
  grid[index] = value;
  return 'changed';
}

/** Applies the line rules to one row or column. Returns false on a contradiction. */
function propagateLine(grid: BinaryGrid, indices: readonly number[]): boolean | 'changed' {
  const n = indices.length;
  const half = n / 2;
  const progress = { changed: false };
  const at = (i: number): number => grid[indices[i] ?? 0] ?? EMPTY;
  const put = (i: number, value: number): boolean => {
    const result = assign(grid, indices[i] ?? 0, value);
    if (result === false) return false;
    if (result === 'changed') progress.changed = true;
    return true;
  };
  for (let i = 0; i < n; i++) {
    const v = at(i);
    if (v === EMPTY) continue;
    if (i + 1 < n && at(i + 1) === v) {
      if (i > 0 && !put(i - 1, 1 - v)) return false;
      if (i + 2 < n && !put(i + 2, 1 - v)) return false;
    }
    if (i + 2 < n && at(i + 2) === v && !put(i + 1, 1 - v)) return false;
  }
  for (let i = 0; i + 2 < n; i++) {
    const v = at(i);
    if (v !== EMPTY && at(i + 1) === v && at(i + 2) === v) return false;
  }
  let ones = 0;
  let zeros = 0;
  for (let i = 0; i < n; i++) {
    const v = at(i);
    if (v === 1) ones++;
    else if (v === 0) zeros++;
  }
  if (ones > half || zeros > half) return false;
  if (ones === half || zeros === half) {
    const fill = ones === half ? 0 : 1;
    for (let i = 0; i < n; i++) if (at(i) === EMPTY && !put(i, fill)) return false;
  }
  return progress.changed ? 'changed' : true;
}

function sameLine(grid: BinaryGrid, a: readonly number[], b: readonly number[]): boolean {
  return a.every((cell, k) => grid[cell] === grid[b[k] ?? 0]);
}

function full(grid: BinaryGrid, indices: readonly number[]): boolean {
  return indices.every((cell) => grid[cell] !== EMPTY);
}

/** No two complete rows (or columns) may be equal. */
function noDuplicates(grid: BinaryGrid, n: number, vertical: boolean): boolean {
  const all = vertical ? linesOf(n).columns : linesOf(n).rows;
  const lines = all.filter((indices) => full(grid, indices));
  for (let a = 0; a < lines.length; a++) {
    for (let b = a + 1; b < lines.length; b++) {
      if (sameLine(grid, lines[a] ?? [], lines[b] ?? [])) return false;
    }
  }
  return true;
}

/**
 * Applies the "no three", "equal counts" and "no equal lines" rules until nothing changes.
 * Returns false on a contradiction.
 */
export function propagate(grid: BinaryGrid, n: number): boolean {
  const lines: number[][] = [];
  for (let line = 0; line < n; line++) {
    lines.push(lineIndices(n, line, false), lineIndices(n, line, true));
  }
  for (let again = true; again;) {
    again = false;
    for (const indices of lines) {
      const result = propagateLine(grid, indices);
      if (result === false) return false;
      if (result === 'changed') again = true;
    }
  }
  return noDuplicates(grid, n, false) && noDuplicates(grid, n, true);
}

/** An empty cell in the line with the fewest empty cells (most constrained); -1 when full. */
function pickBranchCell(grid: BinaryGrid, n: number): number {
  let best = -1;
  let bestEmpty = Infinity;
  for (const indices of linesOf(n).all) {
    let empty = 0;
    let firstEmpty = -1;
    for (const cell of indices) {
      if (grid[cell] === EMPTY) {
        empty++;
        if (firstEmpty < 0) firstEmpty = cell;
      }
    }
    if (empty > 0 && empty < bestEmpty) {
      bestEmpty = empty;
      best = firstEmpty;
    }
  }
  return best;
}

interface Search {
  limit: number;
  count: number;
  /** Search nodes left; the search stops (and reports `exhausted`) when it runs out. */
  budget: number;
  exhausted: boolean;
  random?: Random;
  first?: BinaryGrid;
}

function search(grid: BinaryGrid, n: number, state: Search): void {
  if (state.budget <= 0) {
    state.exhausted = true;
    return;
  }
  state.budget--;
  const work = [...grid];
  if (!propagate(work, n)) return;
  const index = pickBranchCell(work, n);
  if (index < 0) {
    state.count++;
    if (state.first !== undefined && state.count === 1) state.first.push(...work);
    return;
  }
  const order = state.random !== undefined && state.random() < 0.5 ? [1, 0] : [0, 1];
  for (const value of order) {
    if (state.count >= state.limit) return;
    work[index] = value;
    search(work, n, state);
    work[index] = EMPTY;
  }
}

/** Number of solutions, counted up to `limit`. */
export function countSolutions(grid: BinaryGrid, n: number, limit: number): number {
  const state: Search = { limit, count: 0, budget: Infinity, exhausted: false };
  search(grid, n, state);
  return state.count;
}

/** True when the search proves, within `budget` nodes, that the grid has exactly one solution. */
export function isProvenUnique(grid: BinaryGrid, n: number, budget: number): boolean {
  const state: Search = { limit: 2, count: 0, budget, exhausted: false };
  search(grid, n, state);
  return !state.exhausted && state.count === 1;
}

/** A random solution of the grid, or null. */
export function randomSolution(grid: BinaryGrid, n: number, random: Random): BinaryGrid | null {
  const first: BinaryGrid = [];
  search(grid, n, { limit: 1, count: 0, budget: Infinity, exhausted: false, random, first });
  return first.length === 0 ? null : first;
}

/** True when the rules alone (no guessing) fill the whole grid. */
export function solvedByRules(grid: BinaryGrid, n: number): boolean {
  const work = [...grid];
  return propagate(work, n) && !work.includes(EMPTY);
}

/** True when a full grid follows every rule. */
export function isValidSolution(grid: readonly number[], n: number): boolean {
  if (grid.length !== n * n) return false;
  for (const indices of linesOf(n).all) {
    const values = indices.map((cell) => grid[cell] ?? -1);
    if (values.some((v) => v !== 0 && v !== 1)) return false;
    if (values.filter((v) => v === 1).length !== n / 2) return false;
    for (let i = 0; i + 2 < n; i++) {
      if (values[i] === values[i + 1] && values[i] === values[i + 2]) return false;
    }
  }
  return noDuplicates([...grid], n, false) && noDuplicates([...grid], n, true);
}
