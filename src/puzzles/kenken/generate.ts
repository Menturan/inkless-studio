import { pickOne, shuffle } from '../random';
import type { Random } from '../types';
import { randomLatinSquare, searchLatin } from './latin';

export const KENKEN_SIZES = [4, 5, 6] as const;
export type KenkenSize = (typeof KENKEN_SIZES)[number];

/** '+' only, '+' and '−', or all four. */
export const KENKEN_OPERATIONS = ['add', 'addsub', 'all'] as const;
export type KenkenOperations = (typeof KENKEN_OPERATIONS)[number];

/** '' is a single cell that simply shows its digit. */
export type CageOperator = '+' | '−' | '×' | '÷' | '';

export interface Cage {
  /** Cell indexes, row-major, ascending. Always connected. */
  cells: number[];
  operator: CageOperator;
  target: number;
}

export interface KenkenPuzzle {
  size: KenkenSize;
  /** n × n digits, row-major. */
  solution: number[];
  cages: Cage[];
}

const MAX_CAGE = 4;
/** Chance weights for cage sizes 1 to 4 while the partition is drawn. */
const SIZE_WEIGHTS = [0.04, 0.4, 0.36, 0.2];
const FRESH_ATTEMPTS = 40;

function neighbours(cell: number, n: number): number[] {
  const row = Math.floor(cell / n);
  const col = cell % n;
  const result: number[] = [];
  if (row > 0) result.push(cell - n);
  if (col > 0) result.push(cell - 1);
  if (col < n - 1) result.push(cell + 1);
  if (row < n - 1) result.push(cell + n);
  return result;
}

function drawCageSize(random: Random): number {
  let roll = random();
  for (let i = 0; i < SIZE_WEIGHTS.length; i++) {
    roll -= SIZE_WEIGHTS[i] ?? 0;
    if (roll < 0) return i + 1;
  }
  return MAX_CAGE;
}

/** Splits the grid into connected groups of 1 to 4 cells; single cells are kept rare. */
function partition(n: number, random: Random): number[][] {
  const owner = new Array<number>(n * n).fill(-1);
  const groups: number[][] = [];
  for (const start of shuffle(
    random,
    Array.from({ length: n * n }, (_, i) => i),
  )) {
    if (owner[start] !== -1) continue;
    const group = [start];
    owner[start] = groups.length;
    const wanted = drawCageSize(random);
    while (group.length < wanted) {
      const options = group.flatMap((cell) =>
        neighbours(cell, n).filter((next) => owner[next] === -1),
      );
      const next =
        options.length === 0 ? undefined : options[Math.floor(random() * options.length)];
      if (next === undefined) break;
      owner[next] = groups.length;
      group.push(next);
    }
    groups.push(group);
  }
  // Fold single cells into a neighbouring small cage, keeping at most `n / 3` of them.
  let singles = groups.filter((group) => group.length === 1).length;
  for (const group of shuffle(random, groups)) {
    if (singles <= Math.floor(n / 3)) break;
    const cell = group[0];
    if (group.length !== 1 || cell === undefined) continue;
    const options = neighbours(cell, n)
      .map((next) => owner[next] ?? -1)
      .filter((index) => (groups[index]?.length ?? MAX_CAGE) < MAX_CAGE);
    const target = options[Math.floor(random() * options.length)];
    if (target === undefined) continue;
    groups[target]?.push(cell);
    owner[cell] = target;
    group.length = 0;
    singles--;
  }
  return groups.filter((group) => group.length > 0).map((group) => group.sort((a, b) => a - b));
}

function makeCage(
  cells: number[],
  solution: readonly number[],
  operations: KenkenOperations,
  random: Random,
): Cage {
  const values = cells.map((cell) => solution[cell] ?? 0);
  const sum = values.reduce((total, value) => total + value, 0);
  const product = values.reduce((total, value) => total * value, 1);
  if (values.length === 1) return { cells, operator: '', target: sum };
  const choices: Cage[] = [{ cells, operator: '+', target: sum }];
  if (operations === 'all') choices.push({ cells, operator: '×', target: product });
  const [a = 0, b = 0] = values;
  if (values.length === 2 && a !== b) {
    const high = Math.max(a, b);
    const low = Math.min(a, b);
    if (operations !== 'add') choices.push({ cells, operator: '−', target: high - low });
    if (operations === 'all' && high % low === 0) {
      choices.push({ cells, operator: '÷', target: high / low });
    }
  }
  const [first, ...rest] = choices;
  if (first === undefined) throw new Error('No cage');
  return pickOne(random, [first, ...rest]);
}

function cageHolds(cage: Cage, values: readonly number[]): boolean {
  switch (cage.operator) {
    case '':
      return values[0] === cage.target;
    case '+':
      return values.reduce((total, value) => total + value, 0) === cage.target;
    case '×':
      return values.reduce((total, value) => total * value, 1) === cage.target;
    case '−':
      return Math.abs((values[0] ?? 0) - (values[1] ?? 0)) === cage.target;
    case '÷': {
      const high = Math.max(values[0] ?? 0, values[1] ?? 0);
      const low = Math.min(values[0] ?? 0, values[1] ?? 0);
      return low > 0 && high === low * cage.target;
    }
  }
}

/** Up to `limit` Latin squares that satisfy every cage. */
export function solveKenken(n: number, cages: readonly Cage[], limit: number): number[][] {
  const cageOf = new Array<number>(n * n).fill(0);
  cages.forEach((cage, index) => {
    for (const cell of cage.cells) cageOf[cell] = index;
  });
  const last = cages.map((cage) => Math.max(...cage.cells));
  return searchLatin({
    n,
    limit,
    allows: (grid, index) => {
      const k = cageOf[index] ?? 0;
      const cage = cages[k];
      if (cage === undefined) return false;
      if (index === last[k])
        return cageHolds(
          cage,
          cage.cells.map((cell) => grid[cell] ?? 0),
        );
      if (cage.operator === '+' || cage.operator === '×') {
        let sum = 0;
        let product = 1;
        let open = 0;
        for (const cell of cage.cells) {
          const value = grid[cell] ?? 0;
          if (cell <= index && value > 0) {
            sum += value;
            product *= value;
          } else open++;
        }
        if (cage.operator === '+') return sum + open <= cage.target;
        return product <= cage.target && cage.target % product === 0;
      }
      return true;
    },
  });
}

/** A KenKen with exactly one solution: cages are redrawn until the solver finds just one. */
export function generateKenken(
  size: KenkenSize,
  operations: KenkenOperations,
  random: Random,
): KenkenPuzzle {
  for (;;) {
    const solution = randomLatinSquare(size, random);
    for (let attempt = 0; attempt < FRESH_ATTEMPTS; attempt++) {
      const cages = partition(size, random).map((cells) =>
        makeCage(cells, solution, operations, random),
      );
      if (solveKenken(size, cages, 2).length === 1) return { size, solution, cages };
    }
  }
}
