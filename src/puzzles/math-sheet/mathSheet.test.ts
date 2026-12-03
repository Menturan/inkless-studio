import { describe, expect, it } from 'vitest';
import { documentContentSchema } from '../../document/schema';
import type { DocElement, TextElement } from '../../document/schema';
import { seedFor } from '../code';
import { composePuzzle } from '../compose';
import { horizontalExtent } from '../layoutKit';
import { createRandom } from '../random';
import type { LayoutContext, PrintLocale } from '../types';
import { mathSheet, mathSheetDefinition, mathSheetSettingsSchema } from './definition';
import {
  COUNTS,
  OPERATIONS,
  RANGES,
  generateProblems,
  poolFor,
  type MathRange,
  type Operation,
  type Problem,
} from './generate';

const LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
const CODES = Array.from({ length: 20 }, (_, i) =>
  [i, i * 3 + 1, i * 7 + 2, i * 5 + 3].map((n) => LETTERS.charAt(n % LETTERS.length)).join(''),
);

function context(locale: PrintLocale = 'en'): LayoutContext {
  let next = 0;
  return { width: 352, dotsPerMm: 8, locale, newId: () => `e${String(next++)}` };
}

function problems(ops: readonly Operation[], range: MathRange, count: number, code: string) {
  return generateProblems(ops, range, count, createRandom(seedFor('math-sheet', code)));
}

function check(problem: Problem, range: MathRange): void {
  const { a, b, op, result } = problem;
  const limit = range === 'to10' ? 10 : range === 'to20' ? 20 : 100;
  switch (op) {
    case 'add':
      expect(a + b).toBe(result);
      expect(result).toBeLessThanOrEqual(range === 'tables' ? 20 : limit);
      break;
    case 'sub':
      expect(a - b).toBe(result);
      expect(result).toBeGreaterThanOrEqual(0);
      expect(a).toBeLessThanOrEqual(range === 'tables' ? 20 : limit);
      break;
    case 'mul':
      expect(a * b).toBe(result);
      if (range === 'tables') {
        expect(a).toBeLessThanOrEqual(10);
        expect(b).toBeLessThanOrEqual(10);
      } else expect(result).toBeLessThanOrEqual(limit);
      break;
    case 'div':
      expect(a % b).toBe(0);
      expect(a / b).toBe(result);
      expect(b).toBeGreaterThanOrEqual(1);
      if (range === 'tables') expect(b).toBeLessThanOrEqual(10);
      else expect(a).toBeLessThanOrEqual(limit);
  }
}

describe('math problems', () => {
  it.each(RANGES)('are correct, never negative and exact in range %s', (range) => {
    for (const op of OPERATIONS) {
      for (const problem of poolFor(op, range)) check(problem, range);
    }
    for (const code of CODES) {
      for (const problem of problems(OPERATIONS, range, 30, code)) check(problem, range);
    }
  });

  it('uses every chosen operation and only those', () => {
    for (const ops of [['add'], ['sub', 'div'], ['add', 'sub', 'mul']] as Operation[][]) {
      const used = new Set(problems(ops, 'to20', 20, 'K7Q2').map((p) => p.op));
      expect([...used].sort()).toEqual([...ops].sort());
    }
  });

  it('gives the requested count of different problems where the range allows', () => {
    for (const count of COUNTS) {
      const list = problems(OPERATIONS, 'to100', count, 'K7Q2');
      expect(list).toHaveLength(count);
      expect(new Set(list.map((p) => `${String(p.a)}${p.op}${String(p.b)}`)).size).toBe(count);
    }
  });

  it('still fills a sheet when an operation has few distinct problems', () => {
    expect(problems(['mul'], 'to10', 30, 'K7Q2')).toHaveLength(30);
  });

  it('is deterministic and varies with the code', () => {
    expect(problems(['add', 'sub'], 'to20', 20, 'K7Q2')).toEqual(
      problems(['add', 'sub'], 'to20', 20, 'K7Q2'),
    );
    expect(problems(['add', 'sub'], 'to20', 20, 'K7Q2')).not.toEqual(
      problems(['add', 'sub'], 'to20', 20, 'K7Q3'),
    );
  });
});

describe('math sheet kind', () => {
  const settings = { operations: ['add', 'sub', 'mul', 'div'], range: 'to100', count: 30 };

  function sums(elements: readonly DocElement[], name: string): TextElement[] {
    return elements.filter((e): e is TextElement => e.type === 'text' && e.name === name);
  }

  it('lays the sums out in two columns with a blank after each', () => {
    const built = mathSheet.build(settings, createRandom(1), context());
    const texts = sums(built.puzzle.elements, 'Sum');
    expect(texts).toHaveLength(30);
    expect(new Set(texts.map((t) => t.x)).size).toBe(2);
    expect(built.puzzle.elements.filter((e) => e.type === 'line')).toHaveLength(30);
    expect(texts.every((t) => t.fontSize >= 16)).toBe(true);
    const { left, right } = horizontalExtent(built.puzzle);
    expect(left).toBeGreaterThanOrEqual(0);
    expect(right).toBeLessThanOrEqual(352);
  });

  it('answers with the same sums and their results', () => {
    const built = mathSheet.build(settings, createRandom(1), context());
    const puzzle = sums(built.puzzle.elements, 'Sum').map((t) => t.text);
    const answers = sums(built.answers?.elements ?? [], 'Answer').map((t) => t.text);
    expect(answers).toHaveLength(30);
    answers.forEach((line, index) => {
      expect(line.startsWith(puzzle[index] ?? '?')).toBe(true);
      const [left, right] = line.split(' = ');
      const [a, op, b] = (left ?? '').split(' ');
      const x = Number(a);
      const y = Number(b);
      const expected = { '+': x + y, '−': x - y, '×': x * y, '÷': x / y }[op ?? ''];
      expect(Number(right)).toBe(expected);
    });
    expect(
      answers.every(
        (_, i) => (sums(built.answers?.elements ?? [], 'Answer')[i]?.fontSize ?? 0) >= 20,
      ),
    ).toBe(true);
  });

  it('parses settings: at least one operation, canonical order, valid count', () => {
    expect(mathSheetSettingsSchema.parse(undefined)).toEqual({
      operations: ['add', 'sub'],
      range: 'to20',
      count: 20,
    });
    expect(mathSheetSettingsSchema.parse({ operations: [], range: 'x', count: 7 })).toEqual({
      operations: ['add', 'sub'],
      range: 'to20',
      count: 20,
    });
    expect(
      mathSheetSettingsSchema.parse({ operations: ['div', 'add'], range: 'tables', count: 30 }),
    ).toEqual({ operations: ['add', 'div'], range: 'tables', count: 30 });
  });

  it('builds fast', () => {
    let total = 0;
    let slowest = 0;
    for (const code of CODES) {
      const start = performance.now();
      mathSheet.build(settings, createRandom(seedFor('math-sheet', code)), context());
      const elapsed = performance.now() - start;
      total += elapsed;
      slowest = Math.max(slowest, elapsed);
    }
    expect(total / CODES.length).toBeLessThan(250);
    expect(slowest).toBeLessThan(1000);
  });

  it('composes into a valid strip with answers at the bottom', () => {
    const result = composePuzzle({
      puzzle: mathSheet,
      settings,
      code: 'K7Q2',
      heading: 'Math sheet',
      footer: 'Well done',
      printRules: true,
      answers: 'bottom',
      deviceLocale: 'sv',
      printableWidthDots: 384,
      dotsPerMm: 8,
      part: 'puzzle',
      answersLink: null,
    });
    expect(documentContentSchema.safeParse(result.content).success).toBe(true);
    expect(result.content.elements.length).toBeLessThanOrEqual(500);
  });

  it('has Swedish and English printed texts', () => {
    for (const locale of ['sv', 'en'] as const) {
      expect(mathSheetDefinition.printedName(locale)).not.toBe('');
      expect(mathSheetDefinition.rules(locale).text).not.toBe('');
    }
    expect(mathSheetDefinition.printedName('sv')).toBe('Matteblad');
  });
});
