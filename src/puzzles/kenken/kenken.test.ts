import { describe, expect, it } from 'vitest';
import { kenken, kenkenDefinition } from './definition';
import {
  KENKEN_OPERATIONS,
  KENKEN_SIZES,
  generateKenken,
  solveKenken,
  type KenkenOperations,
  type KenkenSize,
} from './generate';
import { randomLatinSquare } from './latin';
import {
  CODES,
  composeFor,
  contextFor,
  expectValidStrip,
  fitsWidth,
  randomFor,
  textsOf,
  timeOver,
} from './testKit';

function make(size: KenkenSize, operations: KenkenOperations, code: string) {
  return generateKenken(size, operations, randomFor('kenken', code));
}

function isLatin(grid: readonly number[], n: number): boolean {
  const ok = (cells: number[]) => [...cells].sort().join('') === '123456789'.slice(0, n);
  for (let u = 0; u < n; u++) {
    const row = Array.from({ length: n }, (_, k) => grid[u * n + k] ?? 0);
    const col = Array.from({ length: n }, (_, k) => grid[k * n + u] ?? 0);
    if (!ok(row) || !ok(col)) return false;
  }
  return true;
}

function connected(cells: readonly number[], n: number): boolean {
  const left = new Set(cells.slice(1));
  const queue = [cells[0] ?? 0];
  for (const cell of queue) {
    for (const next of [
      cell - n,
      cell + n,
      cell % n > 0 ? cell - 1 : -1,
      cell % n < n - 1 ? cell + 1 : -1,
    ]) {
      if (left.delete(next)) queue.push(next);
    }
  }
  return left.size === 0;
}

describe('latin squares', () => {
  it('random squares are valid', () => {
    for (const code of CODES.slice(0, 10)) {
      expect(isLatin(randomLatinSquare(6, randomFor('kenken', code)), 6)).toBe(true);
    }
  });
});

describe.each(KENKEN_SIZES)('kenken generator, size %i', (size) => {
  describe.each(KENKEN_OPERATIONS)('operations %s', (operations) => {
    const puzzles = CODES.map((code) => make(size, operations, code));

    it('has a valid solution that the cages pin down uniquely', () => {
      for (const puzzle of puzzles) {
        expect(isLatin(puzzle.solution, size)).toBe(true);
        const solutions = solveKenken(size, puzzle.cages, 2);
        expect(solutions).toHaveLength(1);
        expect(solutions[0]).toEqual(puzzle.solution);
      }
    });

    it('covers every cell with connected cages of 1 to 4 cells', () => {
      for (const puzzle of puzzles) {
        const seen = puzzle.cages.flatMap((cage) => cage.cells).sort((a, b) => a - b);
        expect(seen).toEqual(Array.from({ length: size * size }, (_, i) => i));
        for (const cage of puzzle.cages) {
          expect(cage.cells.length).toBeGreaterThanOrEqual(1);
          expect(cage.cells.length).toBeLessThanOrEqual(4);
          expect(connected(cage.cells, size)).toBe(true);
          if (cage.cells.length === 1) expect(cage.operator).toBe('');
          if (cage.cells.length > 2) expect(['+', '×']).toContain(cage.operator);
        }
      }
    });

    it('keeps single cells rare', () => {
      const singles = puzzles.map(
        (puzzle) => puzzle.cages.filter((cage) => cage.cells.length === 1).length,
      );
      expect(Math.max(...singles)).toBeLessThanOrEqual(3);
      expect(singles.reduce((a, b) => a + b, 0) / singles.length).toBeLessThan(2.5);
    });

    it('uses only the chosen operations', () => {
      const used = new Set(puzzles.flatMap((puzzle) => puzzle.cages.map((cage) => cage.operator)));
      const allowed =
        operations === 'add'
          ? ['+', '']
          : operations === 'addsub'
            ? ['+', '−', '']
            : ['+', '−', '×', '÷', ''];
      for (const operator of used) expect(allowed).toContain(operator);
      expect(used.has('+')).toBe(true);
      if (operations !== 'add') expect(used.has('−')).toBe(true);
      if (operations === 'all') {
        expect(used.has('×')).toBe(true);
        expect(used.has('÷')).toBe(true);
      }
    });

    it('is deterministic', () => {
      expect(make(size, operations, 'K7Q2')).toEqual(make(size, operations, 'K7Q2'));
      expect(make(size, operations, 'K7Q2')).not.toEqual(make(size, operations, 'K7Q3'));
    });

    it('generates fast', () => {
      const { average, slowest } = timeOver((code) => make(size, operations, code));
      expect(average).toBeLessThan(250);
      expect(slowest).toBeLessThan(1000);
    });
  });
});

describe('kenken definition', () => {
  const largest = { size: 6, operations: 'all' } as const;

  it('parses broken settings to defaults', () => {
    expect(kenken.parseSettings(undefined)).toEqual({ size: 5, operations: 'addsub' });
    expect(kenken.parseSettings({ size: 9, operations: 'x' })).toEqual({
      size: 5,
      operations: 'addsub',
    });
  });

  it('composes a valid, small strip with answers at the bottom', () => {
    for (const size of KENKEN_SIZES) expectValidStrip(kenken, { size, operations: 'all' });
  });

  it('prints the cage targets large enough, inside the width', () => {
    const build = kenken.build(largest, randomFor('kenken', 'K7Q2'), contextFor());
    expect(fitsWidth(build.puzzle.elements, 352)).toBe(true);
    expect(fitsWidth(build.answers?.elements ?? [], 352)).toBe(true);
    const targets = textsOf(build.puzzle.elements).filter((t) => t.name === 'Cage target');
    expect(targets.length).toBeGreaterThan(5);
    for (const target of targets) expect(target.fontSize).toBeGreaterThanOrEqual(16);
    expect(textsOf(build.answers?.elements ?? []).some((t) => t.name === 'Cage target')).toBe(
      false,
    );
  });

  it('puts the target and sign of every multi-cell cage in its top-left cell', () => {
    const puzzle = make(5, 'all', 'K7Q2');
    const build = kenken.build(
      { size: 5, operations: 'all' },
      randomFor('kenken', 'K7Q2'),
      contextFor(),
    );
    const labels = textsOf(build.puzzle.elements)
      .filter((t) => t.name === 'Cage target')
      .map((t) => t.text)
      .sort();
    const expected = puzzle.cages
      .filter((cage) => cage.cells.length > 1)
      .map((cage) => `${String(cage.target)}${cage.operator}`)
      .sort();
    expect(labels).toEqual(expected);
  });

  it('shows the label as the size and has Swedish and English texts', () => {
    expect(kenken.build(largest, randomFor('kenken', 'K7Q2'), contextFor()).label).toBe('6 × 6');
    for (const locale of ['sv', 'en'] as const) {
      expect(kenkenDefinition.printedName(locale)).toBe('KenKen');
      expect(kenkenDefinition.rules(locale).text.length).toBeGreaterThan(40);
    }
    expect(kenkenDefinition.rules('sv').text).not.toBe(kenkenDefinition.rules('en').text);
    expect(
      composeFor(kenken, largest, { deviceLocale: 'sv' }).content.elements.length,
    ).toBeGreaterThan(0);
  });

  it('gives the answers at full size with every digit', () => {
    const build = kenken.build(
      { size: 4, operations: 'add' },
      randomFor('kenken', 'K7Q2'),
      contextFor(),
    );
    const digits = textsOf(build.answers?.elements ?? []).filter((t) => t.name === 'Cell');
    expect(digits).toHaveLength(16);
    for (const digit of digits) expect(digit.fontSize).toBeGreaterThanOrEqual(24);
  });
});
