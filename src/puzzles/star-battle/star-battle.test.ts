import { describe, expect, it } from 'vitest';
import { documentContentSchema } from '../../document/schema';
import { seedFor } from '../code';
import { composePuzzle } from '../compose';
import { createRandom } from '../random';
import { starBattle, starBattleSettingsSchema } from './definition';
import { STAR_SIZES, generateStarBattle, starsFor, type StarSize } from './generate';
import { isValidPlacement, solveStarBattle } from './solver';

const LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
const CODES = Array.from({ length: 30 }, (_, i) =>
  [i, i * 3 + 1, i * 7 + 2, i * 5 + 3].map((n) => LETTERS.charAt(n % LETTERS.length)).join(''),
);

function make(size: StarSize, code: string) {
  return generateStarBattle(size, createRandom(seedFor('star-battle', code)));
}

function connected(size: number, regions: readonly number[], region: number): boolean {
  const cells = regions.flatMap((g, cell) => (g === region ? [cell] : []));
  const first = cells[0];
  if (first === undefined) return false;
  const seen = new Set([first]);
  const stack = [first];
  while (stack.length > 0) {
    const cell = stack.pop() ?? 0;
    const r = Math.floor(cell / size);
    const c = cell % size;
    for (const [nr, nc] of [
      [r - 1, c],
      [r + 1, c],
      [r, c - 1],
      [r, c + 1],
    ] as const) {
      if (nr < 0 || nc < 0 || nr >= size || nc >= size) continue;
      const n = nr * size + nc;
      if (regions[n] === region && !seen.has(n)) {
        seen.add(n);
        stack.push(n);
      }
    }
  }
  return seen.size === cells.length;
}

describe('star battle solver', () => {
  it('finds several solutions on a grid with a single region per row', () => {
    const regions = Array.from({ length: 36 }, (_, i) => Math.floor(i / 6));
    expect(solveStarBattle({ size: 6, stars: 1, regions }, 3).length).toBe(3);
  });

  it('rejects touching stars', () => {
    const regions = Array.from({ length: 16 }, (_, i) => Math.floor(i / 4));
    expect(isValidPlacement({ size: 4, stars: 1, regions }, [0, 5, 10, 15])).toBe(false);
  });
});

describe.each(STAR_SIZES)('star battle generator, size %i', (size) => {
  const puzzles = CODES.map((code) => make(size, code));

  it('has connected regions, a valid solution and exactly one solution', () => {
    for (const puzzle of puzzles) {
      const grid = { size, stars: starsFor(size), regions: puzzle.regions };
      expect(puzzle.regions).toHaveLength(size * size);
      for (let region = 0; region < size; region++) {
        expect(connected(size, puzzle.regions, region)).toBe(true);
      }
      expect(isValidPlacement(grid, puzzle.solution)).toBe(true);
      const solutions = solveStarBattle(grid, 2);
      expect(solutions).toEqual([puzzle.solution]);
    }
  });

  it('uses the right star count', () => {
    expect(starsFor(size)).toBe(size === 10 ? 2 : 1);
  });

  it('is deterministic', () => {
    expect(make(size, 'K7Q2')).toEqual(make(size, 'K7Q2'));
    expect(make(size, 'K7Q2')).not.toEqual(make(size, 'K7Q3'));
  });

  it('generates fast', () => {
    let total = 0;
    let slowest = 0;
    for (const code of CODES.slice(0, 20)) {
      const start = performance.now();
      make(size, code);
      const elapsed = performance.now() - start;
      total += elapsed;
      slowest = Math.max(slowest, elapsed);
    }
    expect(total / 20).toBeLessThan(250);
    expect(slowest).toBeLessThan(1000);
  });
});

describe('star battle definition', () => {
  it('parses settings with defaults', () => {
    expect(starBattle.parseSettings(undefined)).toEqual({ size: 8 });
    expect(starBattleSettingsSchema.parse({ size: 9 })).toEqual({ size: 8 });
    expect(starBattle.parseSettings({ size: 10 })).toEqual({ size: 10 });
  });

  it('has Swedish and English texts', () => {
    for (const locale of ['sv', 'en'] as const) {
      expect(starBattle.printedName(locale)).not.toBe('');
      expect(starBattle.rules(locale).text).not.toBe('');
    }
    expect(starBattle.printedName('sv')).not.toBe(starBattle.printedName('en'));
  });

  it('composes into a valid strip with answers at the bottom and as a separate part', () => {
    const base = {
      answersLink: null,
      puzzle: starBattle,
      settings: { size: 10 },
      code: 'K7Q2',
      heading: 'Star battle',
      footer: 'x',
      printRules: true,
      deviceLocale: 'sv' as const,
      printableWidthDots: 384,
      dotsPerMm: 8,
    };
    const bottom = composePuzzle({ ...base, answers: 'bottom', part: 'puzzle' });
    expect(documentContentSchema.safeParse(bottom.content).success).toBe(true);
    expect(bottom.content.elements.length).toBeLessThanOrEqual(500);
    const separate = composePuzzle({ ...base, answers: 'separate', part: 'answers' });
    expect(documentContentSchema.safeParse(separate.content).success).toBe(true);
    expect(separate.content.elements.some((e) => e.type === 'symbol' && e.name === 'Stars')).toBe(
      true,
    );
  });
});
