import { randomInt, shuffle } from '../random';
import type { Random } from '../types';
import { isValidPlacement, rowChoices, solveStarBattle, type StarGrid } from './solver';

export const STAR_SIZES = [6, 8, 10] as const;
export type StarSize = (typeof STAR_SIZES)[number];

/** Stars per row, column and region. */
export function starsFor(size: StarSize): number {
  return size === 10 ? 2 : 1;
}

export interface StarBattlePuzzle {
  size: StarSize;
  stars: number;
  /** Region number of each cell, row-major. */
  regions: number[];
  /** The solution: star cells, sorted. */
  solution: number[];
}

const MAX_REPAIRS = 25;
const MAX_ATTEMPTS = 60;
/** Other solutions collected per search and broken together. */
const REPAIR_BATCH = 2;

/** A random placement: `stars` per row and column, no two touching. */
function randomPlacement(size: number, stars: number, random: Random): number[] | null {
  const choices = rowChoices(size, stars);
  const columnCount = new Array<number>(size).fill(0);
  const rows: number[][] = [];
  const place = (row: number): boolean => {
    if (row === size) return true;
    const above = rows[row - 1] ?? [];
    for (const columns of shuffle(random, choices)) {
      if (
        columns.some(
          (c) => (columnCount[c] ?? 0) >= stars || above.some((o) => Math.abs(o - c) <= 1),
        )
      ) {
        continue;
      }
      for (const c of columns) columnCount[c] = (columnCount[c] ?? 0) + 1;
      rows[row] = columns;
      // Columns that still need stars must have rows left.
      const rowsLeft = size - row - 1;
      if (columnCount.every((count) => stars - count <= rowsLeft) && place(row + 1)) return true;
      for (const c of columns) columnCount[c] = (columnCount[c] ?? 0) - 1;
    }
    return false;
  };
  if (!place(0)) return null;
  return rows.flatMap((columns, r) => columns.map((c) => r * size + c));
}

function neighbours(size: number, cell: number): number[] {
  const r = Math.floor(cell / size);
  const c = cell % size;
  const result: number[] = [];
  if (r > 0) result.push(cell - size);
  if (r < size - 1) result.push(cell + size);
  if (c > 0) result.push(cell - 1);
  if (c < size - 1) result.push(cell + 1);
  return result;
}

/** Grows one connected area around each seed cell until the grid is covered. */
function growAreas(size: number, seeds: readonly number[], random: Random): number[] {
  const area = new Array<number>(size * size).fill(-1);
  const edge: number[] = [];
  seeds.forEach((cell, index) => {
    area[cell] = index;
    edge.push(cell);
  });
  while (edge.length > 0) {
    const at = randomInt(random, 0, edge.length - 1);
    const cell = edge[at] ?? 0;
    const open = neighbours(size, cell).filter((n) => area[n] === -1);
    const next = open[randomInt(random, 0, open.length - 1)];
    if (next === undefined) {
      edge[at] = edge[edge.length - 1] ?? 0;
      edge.pop();
      continue;
    }
    area[next] = area[cell] ?? 0;
    edge.push(next);
  }
  return area;
}

/** Pairs up touching areas (for two stars per region); null when no pairing exists. */
function pairAreas(
  size: number,
  area: readonly number[],
  count: number,
  random: Random,
): number[] | null {
  const touching: Set<number>[] = Array.from({ length: count }, () => new Set<number>());
  area.forEach((a, cell) => {
    for (const n of neighbours(size, cell)) {
      const b = area[n] ?? a;
      if (b !== a) touching[a]?.add(b);
    }
  });
  const partner = new Array<number>(count).fill(-1);
  const match = (): boolean => {
    const free = partner.indexOf(-1);
    if (free < 0) return true;
    for (const other of shuffle(random, [...(touching[free] ?? [])])) {
      if (partner[other] !== -1) continue;
      partner[free] = other;
      partner[other] = free;
      if (match()) return true;
      partner[free] = -1;
      partner[other] = -1;
    }
    return false;
  };
  return match() ? partner : null;
}

/** Region numbers 0..n-1 from the area numbers (merged pairs share a region). */
function buildRegions(
  size: number,
  stars: number,
  seeds: readonly number[],
  random: Random,
): number[] | null {
  const area = growAreas(size, seeds, random);
  if (stars === 1) return area;
  const partner = pairAreas(size, area, seeds.length, random);
  if (partner === null) return null;
  const number = new Array<number>(seeds.length).fill(-1);
  let next = 0;
  for (let a = 0; a < seeds.length; a++) {
    if (number[a] !== -1) continue;
    number[a] = next;
    number[partner[a] ?? a] = next;
    next++;
  }
  return area.map((a) => number[a] ?? 0);
}

function connectedWithout(
  size: number,
  regions: readonly number[],
  region: number,
  skip: number,
): boolean {
  const cells = regions.flatMap((g, cell) => (g === region && cell !== skip ? [cell] : []));
  const start = cells[0];
  if (start === undefined) return false;
  const seen = new Set<number>([start]);
  const stack = [start];
  while (stack.length > 0) {
    const cell = stack.pop() ?? 0;
    for (const n of neighbours(size, cell)) {
      if (n !== skip && regions[n] === region && !seen.has(n)) {
        seen.add(n);
        stack.push(n);
      }
    }
  }
  return seen.size === cells.length;
}

/**
 * Moves one cell of the other solution into a neighbouring region, which breaks that solution
 * but keeps the intended one (the moved cell holds no intended star). False when no move works.
 */
function breakOtherSolution(
  size: number,
  regions: number[],
  intended: readonly number[],
  other: readonly number[],
  random: Random,
): boolean {
  const candidates = shuffle(
    random,
    other.filter((cell) => !intended.includes(cell)),
  );
  for (const cell of candidates) {
    const own = regions[cell] ?? 0;
    const targets = shuffle(
      random,
      [...new Set(neighbours(size, cell).map((n) => regions[n] ?? own))].filter((g) => g !== own),
    );
    if (targets.length === 0 || !connectedWithout(size, regions, own, cell)) continue;
    const target = targets[0];
    if (target === undefined) continue;
    regions[cell] = target;
    return true;
  }
  return false;
}

/** A puzzle with exactly one solution: random stars, areas grown around them, then repaired. */
export function generateStarBattle(size: StarSize, random: Random): StarBattlePuzzle {
  const stars = starsFor(size);
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    const placement = randomPlacement(size, stars, random);
    if (placement === null) continue;
    const solution = [...placement].sort((a, b) => a - b);
    const regions = buildRegions(size, stars, placement, random);
    if (regions === null) continue;
    for (let repair = 0; repair < MAX_REPAIRS; repair++) {
      const grid: StarGrid = { size, stars, regions };
      const found = solveStarBattle(grid, REPAIR_BATCH);
      const others = found.filter((candidate) => candidate.join() !== solution.join());
      if (others.length === 0) {
        if (found.length === 1) return { size, stars, regions, solution };
        break;
      }
      let broke = false;
      for (const other of others) {
        // An earlier move in this round may already have broken this one.
        if (!isValidPlacement({ size, stars, regions }, other)) {
          broke = true;
          continue;
        }
        if (breakOtherSolution(size, regions, solution, other, random)) broke = true;
      }
      if (!broke) break;
    }
  }
  throw new Error('Star battle generation failed');
}
