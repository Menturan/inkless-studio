import { randomInt, shuffle } from '../random';
import type { Random } from '../types';
import { UNKNOWN, solve, solvedByRules, topologyOf, type Topology } from './solver';

export const SLITHERLINK_SIZES = ['5x5', '7x7', '8x10'] as const;
export type SlitherlinkSize = (typeof SLITHERLINK_SIZES)[number];
export const SLITHERLINK_LEVELS = ['easy', 'hard'] as const;
export type SlitherlinkLevel = (typeof SLITHERLINK_LEVELS)[number];

/** Columns × rows of each size. */
export const SIZE_DIMENSIONS: Record<SlitherlinkSize, { cols: number; rows: number }> = {
  '5x5': { cols: 5, rows: 5 },
  '7x7': { cols: 7, rows: 7 },
  '8x10': { cols: 8, rows: 10 },
};

export interface SlitherlinkPuzzle {
  cols: number;
  rows: number;
  /** One clue per cell, row-major; -1 = no clue. */
  clues: number[];
  /** Per edge (horizontal edges first, see `solver.ts`): 1 = part of the loop. */
  loop: number[];
}

/** Search nodes allowed when proving a clue can go; running out keeps the clue. */
const SEARCH_BUDGET = 150;
const MAX_ATTEMPTS = 40;

/** Inside = true. A simply connected region whose outline is one loop without touching itself. */
function randomRegion(rows: number, cols: number, random: Random): boolean[] {
  const inside = new Array<boolean>(rows * cols).fill(false);
  const at = (r: number, c: number): boolean =>
    r >= 0 && r < rows && c >= 0 && c < cols && inside[r * cols + c] === true;
  const valid = (): boolean => {
    // No vertex where two inside cells touch only diagonally.
    for (let r = 0; r <= rows; r++) {
      for (let c = 0; c <= cols; c++) {
        const a = at(r - 1, c - 1);
        const b = at(r - 1, c);
        const d = at(r, c - 1);
        const e = at(r, c);
        if (a === e && b === d && a !== b) return false;
      }
    }
    // The outside (including beyond the grid) stays connected: no holes.
    const outside = new Set<number>();
    const stack: [number, number][] = [[-1, -1]];
    outside.add(0);
    while (stack.length > 0) {
      const [r, c] = stack.pop() ?? [0, 0];
      for (const [dr, dc] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ] as const) {
        const nr = r + dr;
        const nc = c + dc;
        if (nr < -1 || nr > rows || nc < -1 || nc > cols || at(nr, nc)) continue;
        const key = (nr + 1) * (cols + 2) + (nc + 1);
        if (outside.has(key)) continue;
        outside.add(key);
        stack.push([nr, nc]);
      }
    }
    const total = (rows + 2) * (cols + 2);
    const insideCount = inside.filter(Boolean).length;
    return outside.size === total - insideCount;
  };
  const start = randomInt(random, 0, rows * cols - 1);
  inside[start] = true;
  const target = Math.round(rows * cols * (0.45 + random() * 0.2));
  let size = 1;
  let stalled = 0;
  while (size < target && stalled < rows * cols * 3) {
    const candidates: number[] = [];
    for (let i = 0; i < rows * cols; i++) {
      if (inside[i] === true) continue;
      const r = Math.floor(i / cols);
      const c = i % cols;
      if (at(r - 1, c) || at(r + 1, c) || at(r, c - 1) || at(r, c + 1)) candidates.push(i);
    }
    const pick = candidates[randomInt(random, 0, candidates.length - 1)];
    if (pick === undefined) break;
    inside[pick] = true;
    if (valid()) {
      size++;
      stalled = 0;
    } else {
      inside[pick] = false;
      stalled++;
    }
  }
  return inside;
}

/** The loop edges (1/0 per edge) around a region, and each cell's clue. */
function outline(
  inside: readonly boolean[],
  topology: Topology,
): { loop: number[]; clues: number[] } {
  const { rows, cols } = topology;
  const at = (r: number, c: number): boolean =>
    r >= 0 && r < rows && c >= 0 && c < cols && inside[r * cols + c] === true;
  const loop = new Array<number>(topology.edgeCount).fill(0);
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const edges = topology.cellEdges[r * cols + c];
      if (edges === undefined) continue;
      const here = at(r, c);
      const [top, bottom, left, right] = edges;
      if (here !== at(r - 1, c)) loop[top] = 1;
      if (here !== at(r + 1, c)) loop[bottom] = 1;
      if (here !== at(r, c - 1)) loop[left] = 1;
      if (here !== at(r, c + 1)) loop[right] = 1;
    }
  }
  const clues = topology.cellEdges.map((edges) =>
    edges.reduce((sum, edge) => sum + (loop[edge] ?? 0), 0),
  );
  return { loop, clues };
}

/**
 * Draws a random loop, gives every cell its clue, then removes clues in random order while the
 * puzzle stays unique. Easy puzzles must stay solvable by the rules alone (no guessing); hard
 * puzzles may need a search, so they keep fewer clues.
 */
export function generateSlitherlink(
  size: SlitherlinkSize,
  level: SlitherlinkLevel,
  random: Random,
): SlitherlinkPuzzle {
  const { cols, rows } = SIZE_DIMENSIONS[size];
  const topology = topologyOf(rows, cols);
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    const inside = randomRegion(rows, cols, random);
    const { loop, clues } = outline(inside, topology);
    if (!loop.includes(1) || solve(clues, topology, 2).count !== 1) continue;
    const order = shuffle(
      random,
      clues.map((_, i) => i),
    );
    for (const cell of order) {
      const clue = clues[cell] ?? UNKNOWN;
      clues[cell] = UNKNOWN;
      let keeps = solvedByRules(clues, topology);
      if (!keeps && level === 'hard') {
        const result = solve(clues, topology, 2, SEARCH_BUDGET);
        keeps = !result.exhausted && result.count === 1;
      }
      if (!keeps) clues[cell] = clue;
    }
    return { cols, rows, clues, loop };
  }
  throw new Error('Slitherlink generation failed');
}
