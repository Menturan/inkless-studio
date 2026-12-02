import { randomInt, shuffle } from '../random';
import type { Random } from '../types';

export const MAZE_SHAPES = ['square', 'round'] as const;
export type MazeShape = (typeof MAZE_SHAPES)[number];
export const MAZE_SIZES = ['small', 'medium', 'large'] as const;
export type MazeSize = (typeof MAZE_SIZES)[number];

/** A path of cell indices through the maze, from the entrance cell to the exit cell. */
export type CellPath = number[];

export interface SquareMaze {
  cols: number;
  rows: number;
  /** `(rows + 1) × cols`: the wall on line r (above row r) in column c. */
  horizontal: boolean[];
  /** `rows × (cols + 1)`: the wall on line c (left of column c) in row r. */
  vertical: boolean[];
  /** Column of the gap in the top wall / bottom wall. */
  entranceColumn: number;
  exitColumn: number;
  /** Cell indices (`row * cols + col`) from the entrance cell to the exit cell. */
  solution: CellPath;
}

/** Shortest (the only) route between two cells of a spanning tree given as neighbour lists. */
function route(neighbours: readonly (readonly number[])[], from: number, to: number): CellPath {
  const parent = new Array<number>(neighbours.length).fill(-2);
  parent[from] = -1;
  const queue = [from];
  for (const cell of queue) {
    if (cell === to) break;
    for (const next of neighbours[cell] ?? []) {
      if (parent[next] === -2) {
        parent[next] = cell;
        queue.push(next);
      }
    }
  }
  const path: CellPath = [];
  for (let cell = to; cell !== -1; cell = parent[cell] ?? -1) path.push(cell);
  return path.reverse();
}

/** A perfect maze by randomised depth-first search (long, winding corridors). */
export function generateSquareMaze(cols: number, rows: number, random: Random): SquareMaze {
  const horizontal = new Array<boolean>((rows + 1) * cols).fill(true);
  const vertical = new Array<boolean>(rows * (cols + 1)).fill(true);
  const open: number[][] = Array.from({ length: cols * rows }, () => []);
  const visited = new Array<boolean>(cols * rows).fill(false);
  const start = randomInt(random, 0, cols * rows - 1);
  visited[start] = true;
  const stack = [start];
  while (stack.length > 0) {
    const cell = stack[stack.length - 1] ?? 0;
    const r = Math.floor(cell / cols);
    const c = cell % cols;
    const options: { to: number; carve: () => void }[] = [];
    if (r > 0 && visited[cell - cols] !== true) {
      options.push({ to: cell - cols, carve: () => (horizontal[r * cols + c] = false) });
    }
    if (r < rows - 1 && visited[cell + cols] !== true) {
      options.push({ to: cell + cols, carve: () => (horizontal[(r + 1) * cols + c] = false) });
    }
    if (c > 0 && visited[cell - 1] !== true) {
      options.push({ to: cell - 1, carve: () => (vertical[r * (cols + 1) + c] = false) });
    }
    if (c < cols - 1 && visited[cell + 1] !== true) {
      options.push({ to: cell + 1, carve: () => (vertical[r * (cols + 1) + c + 1] = false) });
    }
    const chosen = options[randomInt(random, 0, options.length - 1)];
    if (chosen === undefined) {
      stack.pop();
      continue;
    }
    chosen.carve();
    open[cell]?.push(chosen.to);
    open[chosen.to]?.push(cell);
    visited[chosen.to] = true;
    stack.push(chosen.to);
  }
  // Entrance on the left half of the top, exit on the right half of the bottom (or mirrored).
  const half = Math.floor(cols / 2);
  const leftColumn = randomInt(random, 0, Math.max(0, half - 1));
  const rightColumn = randomInt(random, Math.min(cols - 1, half), cols - 1);
  const mirrored = random() < 0.5;
  const entranceColumn = mirrored ? rightColumn : leftColumn;
  const exitColumn = mirrored ? leftColumn : rightColumn;
  horizontal[entranceColumn] = false;
  horizontal[rows * cols + exitColumn] = false;
  return {
    cols,
    rows,
    horizontal,
    vertical,
    entranceColumn,
    exitColumn,
    solution: route(open, entranceColumn, (rows - 1) * cols + exitColumn),
  };
}

export interface RoundMaze {
  /** Cells per ring; ring 0 is the single centre cell. */
  ringCounts: number[];
  /** Index of the first cell of each ring. */
  ringStart: number[];
  /** Pairs `a-b` (a < b, cell indices) that are open to walk through. */
  passages: Set<string>;
  /** Outer-ring cells with a gap in the outer wall (the top and the bottom one). */
  entranceCell: number;
  exitCell: number;
  solution: CellPath;
}

export const ROUND_RINGS: Record<MazeSize, number> = { small: 6, medium: 8, large: 10 };

/** Cells per ring: the arc of a cell stays close to its ring's height. */
export function ringCountsFor(rings: number): number[] {
  const counts = [1, 6];
  for (let k = 2; k < rings; k++) {
    const before = counts[k - 1] ?? 6;
    counts.push((2 * Math.PI * (k + 0.5)) / before > 2 ? before * 2 : before);
  }
  return counts.slice(0, rings);
}

export function passageKey(a: number, b: number): string {
  return a < b ? `${String(a)}-${String(b)}` : `${String(b)}-${String(a)}`;
}

/** Cell neighbours of a theta maze: same ring, one ring in, the cells one ring out. */
export function roundNeighbours(
  ringCounts: readonly number[],
  ringStart: readonly number[],
): number[][] {
  const total = (ringStart[ringCounts.length - 1] ?? 0) + (ringCounts[ringCounts.length - 1] ?? 0);
  const result: number[][] = Array.from({ length: total }, () => []);
  const link = (a: number, b: number): void => {
    result[a]?.push(b);
    result[b]?.push(a);
  };
  for (let k = 1; k < ringCounts.length; k++) {
    const count = ringCounts[k] ?? 1;
    const start = ringStart[k] ?? 0;
    for (let j = 0; j < count; j++) {
      link(start + j, start + ((j + 1) % count));
      if (k === 1) link(start + j, 0);
      else {
        const inner = ringCounts[k - 1] ?? 1;
        const parent = count === inner ? j : Math.floor(j / 2);
        link(start + j, (ringStart[k - 1] ?? 0) + parent);
      }
    }
  }
  return result;
}

/** A perfect circular maze; entrance at the top and exit at the bottom of the outer ring. */
export function generateRoundMaze(rings: number, random: Random): RoundMaze {
  const ringCounts = ringCountsFor(rings);
  const ringStart: number[] = [];
  let offset = 0;
  for (const count of ringCounts) {
    ringStart.push(offset);
    offset += count;
  }
  const neighbours = roundNeighbours(ringCounts, ringStart);
  const passages = new Set<string>();
  const open: number[][] = Array.from({ length: offset }, () => []);
  const visited = new Array<boolean>(offset).fill(false);
  const start = randomInt(random, 0, offset - 1);
  visited[start] = true;
  const stack = [start];
  while (stack.length > 0) {
    const cell = stack[stack.length - 1] ?? 0;
    const options = shuffle(
      random,
      (neighbours[cell] ?? []).filter((n) => visited[n] !== true),
    );
    const next = options[0];
    if (next === undefined) {
      stack.pop();
      continue;
    }
    passages.add(passageKey(cell, next));
    open[cell]?.push(next);
    open[next]?.push(cell);
    visited[next] = true;
    stack.push(next);
  }
  const outerCount = ringCounts[rings - 1] ?? 1;
  const outerStart = ringStart[rings - 1] ?? 0;
  const entranceCell = outerStart;
  const exitCell = outerStart + outerCount / 2;
  return {
    ringCounts,
    ringStart,
    passages,
    entranceCell,
    exitCell,
    solution: route(open, entranceCell, exitCell),
  };
}
