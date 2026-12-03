import { describe, expect, it } from 'vitest';
import { documentContentSchema } from '../../document/schema';
import { composePuzzle } from '../compose';
import { horizontalExtent } from '../layoutKit';
import { createRandom } from '../random';
import type { LayoutContext, PrintLocale } from '../types';
import {
  MAX_BOARDS,
  MAX_LENGTH_MM,
  MIN_BOARDS,
  MIN_LENGTH_MM,
  ticTacToe,
  ticTacToeDefinition,
  ticTacToeSettingsSchema,
} from './definition';
import { fiveGeometry, boardsGeometry } from './layout';
import { PathData, linesSymbol, pathSymbol } from './pathSymbol';

function context(locale: PrintLocale = 'en'): LayoutContext {
  let next = 0;
  return { width: 352, dotsPerMm: 8, locale, newId: () => `e${String(next++)}` };
}

function build(settings: unknown, locale: PrintLocale = 'en') {
  return ticTacToe.build(settings, createRandom(1), context(locale));
}

describe('three in a row', () => {
  it.each([MIN_BOARDS, 5, MAX_BOARDS])('draws %s boards of four lines in two columns', (boards) => {
    const built = build({ mode: 'three', boards });
    expect(built.puzzle.elements).toHaveLength(boards * 4);
    expect(built.answers).toBeNull();
    const xs = new Set(
      built.puzzle.elements.map((e) => Math.min(e.x, e.x + (e.type === 'line' ? e.dx : 0))),
    );
    // Two columns: board lines start at only a handful of x positions.
    expect(xs.size).toBeLessThanOrEqual(6);
    const { left, right } = horizontalExtent(built.puzzle);
    expect(left).toBeGreaterThanOrEqual(0);
    expect(right).toBeLessThanOrEqual(352);
    const g = boardsGeometry(context(), boards);
    expect(g.rows).toBe(Math.ceil(boards / 2));
    expect(built.puzzle.height).toBe(g.height);
  });
});

describe('five in a row', () => {
  it.each([MIN_LENGTH_MM, 100, MAX_LENGTH_MM])(
    'fills the width with square cells about %s mm long',
    (lengthMm) => {
      const g = fiveGeometry(context(), lengthMm);
      expect(g.width).toBeLessThanOrEqual(352);
      expect(g.width).toBeGreaterThan(352 * 0.9);
      expect(Math.abs(g.height - lengthMm * 8)).toBeLessThan(g.cell);
      const built = build({ mode: 'five', lengthMm });
      expect(built.puzzle.height).toBeGreaterThanOrEqual(g.height);
      expect(built.puzzle.height).toBeLessThanOrEqual(lengthMm * 8 + 4);
      const { left, right } = horizontalExtent(built.puzzle);
      expect(left).toBeGreaterThanOrEqual(0);
      expect(right).toBeLessThanOrEqual(352);
      // Every symbol is as wide as the grid so the composer centres the block correctly.
      for (const element of built.puzzle.elements) {
        if (element.type === 'symbol') expect(element.size).toBeLessThanOrEqual(g.width);
      }
    },
  );
});

describe('tic-tac-toe kind', () => {
  it('parses settings with defaults and limits', () => {
    expect(ticTacToeSettingsSchema.parse(undefined)).toEqual({
      mode: 'three',
      boards: 6,
      lengthMm: 100,
    });
    expect(ticTacToeSettingsSchema.parse({ mode: 'five', boards: 99, lengthMm: 10 })).toEqual({
      mode: 'five',
      boards: 6,
      lengthMm: 100,
    });
  });

  it('composes the largest settings into a valid strip of at most 500 elements', () => {
    for (const settings of [
      { mode: 'three', boards: 12, lengthMm: 100 },
      { mode: 'five', boards: 6, lengthMm: 300 },
    ]) {
      const result = composePuzzle({
        puzzle: ticTacToe,
        settings,
        code: 'K7Q2',
        heading: 'Tic-tac-toe',
        footer: 'Have fun',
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
    }
  });

  it('builds fast', () => {
    const start = performance.now();
    for (let i = 0; i < 20; i++) build({ mode: 'five', lengthMm: 300 });
    expect((performance.now() - start) / 20).toBeLessThan(250);
  });

  it('has Swedish and English printed texts', () => {
    for (const locale of ['sv', 'en'] as const) {
      expect(ticTacToeDefinition.printedName(locale)).not.toBe('');
      expect(ticTacToeDefinition.rules(locale).text).not.toBe('');
    }
    expect(build({ mode: 'three' }, 'sv').label).toBe('3 i rad');
    expect(build({ mode: 'five' }, 'en').label).toBe('5 in a row');
  });
});

describe('path symbols', () => {
  it('stay within the schema limits for a tall grid', () => {
    const symbol = linesSymbol(context(), {
      x: 0,
      y: 0,
      width: 342,
      height: 2400,
      verticals: [38, 76],
      horizontals: [38],
    });
    expect(symbol.viewBox).toBe(1000);
    expect(symbol.strokeWidth).toBeGreaterThanOrEqual(0.25);
    expect(symbol.strokeWidth).toBeLessThanOrEqual(10);
  });

  it('write circles with arcs and split nothing short', () => {
    const path = new PathData().circle(10, 10, 5);
    const symbol = pathSymbol(context(), {
      x: 0,
      y: 0,
      width: 20,
      height: 20,
      path,
      mode: 'fill',
    });
    expect(symbol.paths[0]).toContain('A5 5 0 1 0');
  });
});
