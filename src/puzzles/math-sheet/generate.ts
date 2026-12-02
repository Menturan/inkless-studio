import { randomInt, shuffle } from '../random';
import type { Random } from '../types';

export const OPERATIONS = ['add', 'sub', 'mul', 'div'] as const;
export type Operation = (typeof OPERATIONS)[number];

export const RANGES = ['to10', 'to20', 'to100', 'tables'] as const;
export type MathRange = (typeof RANGES)[number];

export const COUNTS = [10, 20, 30] as const;
export type MathCount = (typeof COUNTS)[number];

export const OPERATION_SYMBOLS: Record<Operation, string> = {
  add: '+',
  sub: '−',
  mul: '×',
  div: '÷',
};

export interface Problem {
  a: number;
  b: number;
  op: Operation;
  result: number;
}

/** "7 + 5 =" */
export function expression(problem: Problem): string {
  return `${String(problem.a)} ${OPERATION_SYMBOLS[problem.op]} ${String(problem.b)} =`;
}

const LIMITS: Record<MathRange, number> = { to10: 10, to20: 20, to100: 100, tables: 100 };

/** Every problem the operation can pose in the range (no negative results, exact division). */
export function poolFor(op: Operation, range: MathRange): Problem[] {
  const limit = LIMITS[range];
  // Adding and subtracting stay within 20 on the times-tables sheet.
  const sumLimit = range === 'tables' ? 20 : limit;
  const factorMin = range === 'tables' ? 1 : 2;
  const pool: Problem[] = [];
  switch (op) {
    case 'add':
      for (let result = 2; result <= sumLimit; result++) {
        for (let a = 1; a < result; a++) pool.push({ a, b: result - a, op, result });
      }
      break;
    case 'sub':
      for (let a = 2; a <= sumLimit; a++) {
        for (let b = 1; b < a; b++) pool.push({ a, b, op, result: a - b });
      }
      break;
    case 'mul':
      for (let a = factorMin; a <= 10; a++) {
        for (let b = factorMin; b <= 10; b++) {
          if (a * b <= limit) pool.push({ a, b, op, result: a * b });
        }
      }
      break;
    case 'div': {
      const quotientMin = range === 'to100' ? 2 : 1;
      for (let divisor = factorMin; divisor <= 10; divisor++) {
        for (let quotient = quotientMin; quotient <= 10; quotient++) {
          if (divisor * quotient <= limit) {
            pool.push({ a: divisor * quotient, b: divisor, op, result: quotient });
          }
        }
      }
      break;
    }
  }
  return pool;
}

function key(problem: Problem): string {
  return `${String(problem.a)}${problem.op}${String(problem.b)}`;
}

/**
 * `count` problems that cycle through the chosen operations in a shuffled order. Problems differ
 * from each other unless an operation has fewer distinct problems than the sheet needs.
 */
export function generateProblems(
  operations: readonly Operation[],
  range: MathRange,
  count: number,
  random: Random,
): Problem[] {
  const pools = new Map(operations.map((op) => [op, poolFor(op, range)]));
  const used = new Set<string>();
  const problems: Problem[] = [];
  let order: Operation[] = [];
  while (problems.length < count) {
    if (order.length === 0) order = shuffle(random, operations);
    const op = order.pop();
    const pool = op === undefined ? undefined : pools.get(op);
    if (pool === undefined || pool.length === 0) throw new Error('No problems for the settings');
    let chosen = pool[randomInt(random, 0, pool.length - 1)];
    for (
      let attempt = 0;
      attempt < 30 && chosen !== undefined && used.has(key(chosen));
      attempt++
    ) {
      chosen = pool[randomInt(random, 0, pool.length - 1)];
    }
    if (chosen === undefined) throw new Error('No problem chosen');
    used.add(key(chosen));
    problems.push(chosen);
  }
  return problems;
}
