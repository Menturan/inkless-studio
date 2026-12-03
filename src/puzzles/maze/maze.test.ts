import { describe, expect, it } from 'vitest';
import { documentContentSchema } from '../../document/schema';
import { seedFor } from '../code';
import { composePuzzle } from '../compose';
import { createRandom } from '../random';
import { maze, mazeSettingsSchema, type MazeSettings } from './definition';
import {
  MAZE_SIZES,
  ROUND_RINGS,
  generateRoundMaze,
  generateSquareMaze,
  passageKey,
  roundNeighbours,
  type MazeSize,
} from './generate';
import { SQUARE_CELL, squareColumns, squareRows } from './layout';

const LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
const CODES = Array.from({ length: 20 }, (_, i) =>
  [i, i * 3 + 1, i * 7 + 2, i * 5 + 3].map((n) => LETTERS.charAt(n % LETTERS.length)).join(''),
);

function random(code: string) {
  return createRandom(seedFor('maze', code));
}

const CONTEXT = { width: 352, dotsPerMm: 8, locale: 'en' as const, newId: () => 'x' };

/** Cells reachable from `from` through open passages of a square maze. */
function reachable(m: ReturnType<typeof generateSquareMaze>, from: number): number {
  const seen = new Set([from]);
  const stack = [from];
  while (stack.length > 0) {
    const cell = stack.pop() ?? 0;
    const r = Math.floor(cell / m.cols);
    const c = cell % m.cols;
    const moves: [number, boolean][] = [
      [cell - m.cols, r > 0 && !m.horizontal[r * m.cols + c]],
      [cell + m.cols, r < m.rows - 1 && !m.horizontal[(r + 1) * m.cols + c]],
      [cell - 1, c > 0 && !m.vertical[r * (m.cols + 1) + c]],
      [cell + 1, c < m.cols - 1 && !m.vertical[r * (m.cols + 1) + c + 1]],
    ];
    for (const [next, open] of moves) {
      if (open && !seen.has(next)) {
        seen.add(next);
        stack.push(next);
      }
    }
  }
  return seen.size;
}

describe('square maze', () => {
  it('is a perfect maze: every cell reachable, one path (cells - 1 open walls)', () => {
    for (const code of CODES) {
      const m = generateSquareMaze(9, 14, random(code));
      expect(reachable(m, 0)).toBe(9 * 14);
      let open = 0;
      for (let r = 1; r < m.rows; r++) {
        for (let c = 0; c < m.cols; c++) if (!m.horizontal[r * m.cols + c]) open++;
      }
      for (let r = 0; r < m.rows; r++) {
        for (let c = 1; c < m.cols; c++) if (!m.vertical[r * (m.cols + 1) + c]) open++;
      }
      expect(open).toBe(9 * 14 - 1);
    }
  });

  it('has an entrance on top, an exit at the bottom and a valid route between them', () => {
    for (const code of CODES) {
      const m = generateSquareMaze(10, 12, random(code));
      expect(m.horizontal[m.entranceColumn]).toBe(false);
      expect(m.horizontal[m.rows * m.cols + m.exitColumn]).toBe(false);
      expect(m.solution[0]).toBe(m.entranceColumn);
      expect(m.solution[m.solution.length - 1]).toBe((m.rows - 1) * m.cols + m.exitColumn);
      for (let i = 0; i + 1 < m.solution.length; i++) {
        const a = m.solution[i] ?? 0;
        const b = m.solution[i + 1] ?? 0;
        const [from, to] = a < b ? [a, b] : [b, a];
        if (to - from === m.cols) {
          expect(m.horizontal[Math.floor(to / m.cols) * m.cols + (to % m.cols)]).toBe(false);
        } else {
          expect(to - from).toBe(1);
          expect(m.vertical[Math.floor(to / m.cols) * (m.cols + 1) + (to % m.cols)]).toBe(false);
        }
      }
    }
  });

  it('is deterministic', () => {
    expect(generateSquareMaze(8, 8, random('K7Q2'))).toEqual(
      generateSquareMaze(8, 8, random('K7Q2')),
    );
    expect(generateSquareMaze(8, 8, random('K7Q2'))).not.toEqual(
      generateSquareMaze(8, 8, random('K7Q3')),
    );
  });
});

describe('round maze', () => {
  it.each(MAZE_SIZES)('is a perfect maze with the ring count of size %s', (size) => {
    const rings = ROUND_RINGS[size];
    for (const code of CODES) {
      const m = generateRoundMaze(rings, random(code));
      const cells = m.ringCounts.reduce((sum, n) => sum + n, 0);
      expect(m.ringCounts).toHaveLength(rings);
      expect(m.passages.size).toBe(cells - 1);
      const neighbours = roundNeighbours(m.ringCounts, m.ringStart);
      const seen = new Set([0]);
      const stack = [0];
      while (stack.length > 0) {
        const cell = stack.pop() ?? 0;
        for (const next of neighbours[cell] ?? []) {
          if (m.passages.has(passageKey(cell, next)) && !seen.has(next)) {
            seen.add(next);
            stack.push(next);
          }
        }
      }
      expect(seen.size).toBe(cells);
      expect(m.solution[0]).toBe(m.entranceCell);
      expect(m.solution[m.solution.length - 1]).toBe(m.exitCell);
      for (let i = 0; i + 1 < m.solution.length; i++) {
        expect(m.passages.has(passageKey(m.solution[i] ?? 0, m.solution[i + 1] ?? 0))).toBe(true);
      }
    }
  });
});

describe('maze layout', () => {
  it('fills the requested length and grows with it', () => {
    for (const size of MAZE_SIZES) {
      const cell = SQUARE_CELL[size].cell;
      for (const mm of [40, 80, 160, 300]) {
        const build = maze.build({ shape: 'square', size, lengthMm: mm }, random('K7Q2'), CONTEXT);
        const rows = squareRows(size, mm, 8);
        expect(build.puzzle.height).toBeLessThanOrEqual(mm * 8);
        expect(build.puzzle.height).toBeGreaterThan(mm * 8 - cell);
        expect(rows).toBeGreaterThanOrEqual(3);
      }
      expect(squareRows(size, 160, 8)).toBeGreaterThan(squareRows(size, 80, 8));
    }
  });

  it('uses smaller cells, so more of them, for larger sizes', () => {
    const columns = MAZE_SIZES.map((size: MazeSize) => squareColumns(CONTEXT, size));
    expect(columns[0]).toBeLessThan(columns[1] ?? 0);
    expect(columns[1]).toBeLessThan(columns[2] ?? 0);
  });

  it('ignores the length for round mazes and uses more rings for larger sizes', () => {
    const a = maze.build({ shape: 'round', size: 'medium', lengthMm: 40 }, random('K7Q2'), CONTEXT);
    const b = maze.build(
      { shape: 'round', size: 'medium', lengthMm: 300 },
      random('K7Q2'),
      CONTEXT,
    );
    expect(a.puzzle.height).toBe(b.puzzle.height);
    expect(ROUND_RINGS.small).toBeLessThan(ROUND_RINGS.medium);
    expect(ROUND_RINGS.medium).toBeLessThan(ROUND_RINGS.large);
  });

  it('draws walls in a few symbols and the answers add the solution', () => {
    const build = maze.build(
      { shape: 'square', size: 'medium', lengthMm: 80 },
      random('K7Q2'),
      CONTEXT,
    );
    expect(build.puzzle.elements.every((e) => e.type === 'symbol')).toBe(true);
    expect(build.puzzle.elements.some((e) => e.name === 'Solution')).toBe(false);
    expect(build.answers?.elements.some((e) => e.name === 'Solution')).toBe(true);
  });
});

describe('maze definition', () => {
  it('parses settings with defaults', () => {
    expect(maze.parseSettings(undefined)).toEqual({
      shape: 'square',
      size: 'medium',
      lengthMm: 80,
    });
    expect(mazeSettingsSchema.parse({ shape: 'round', size: 'x', lengthMm: 1000 })).toEqual({
      shape: 'round',
      size: 'medium',
      lengthMm: 80,
    });
  });

  it('has Swedish and English texts', () => {
    for (const locale of ['sv', 'en'] as const) {
      expect(maze.printedName(locale)).not.toBe('');
      expect(maze.rules(locale).text).not.toBe('');
    }
    expect(maze.printedName('sv')).not.toBe(maze.printedName('en'));
  });
});

const LARGEST: MazeSettings[] = [
  { shape: 'square', size: 'large', lengthMm: 300 },
  { shape: 'square', size: 'small', lengthMm: 300 },
  { shape: 'round', size: 'large', lengthMm: 80 },
];

describe.each(LARGEST)('maze %o', (settings) => {
  it('generates fast', () => {
    let total = 0;
    let slowest = 0;
    for (const code of CODES) {
      const start = performance.now();
      maze.build(settings, random(code), CONTEXT);
      const elapsed = performance.now() - start;
      total += elapsed;
      slowest = Math.max(slowest, elapsed);
    }
    expect(total / CODES.length).toBeLessThan(250);
    expect(slowest).toBeLessThan(1000);
  });

  it('composes into a valid strip of at most 500 elements, answers at the bottom', () => {
    const base = {
      answersLink: null,
      puzzle: maze,
      settings,
      code: 'K7Q2',
      heading: 'Maze',
      footer: 'Good luck',
      printRules: true,
      deviceLocale: 'sv' as const,
      printableWidthDots: 384,
      dotsPerMm: 8,
    };
    for (const input of [
      { ...base, answers: 'bottom' as const, part: 'puzzle' as const },
      { ...base, answers: 'separate' as const, part: 'answers' as const },
    ]) {
      const result = composePuzzle(input);
      expect(documentContentSchema.safeParse(result.content).success).toBe(true);
      expect(result.content.elements.length).toBeLessThanOrEqual(500);
    }
  });
});
