import { describe, expect, it } from 'vitest';
import { documentContentSchema } from '../../document/schema';
import type { DocElement, TextElement } from '../../document/schema';
import { composePuzzle } from '../compose';
import { horizontalExtent } from '../layoutKit';
import { createRandom } from '../random';
import type { LayoutContext, PrintLocale } from '../types';
import { battleship, battleshipDefinition, battleshipSettingsSchema } from './definition';
import { BATTLESHIP_SIZES, FLEETS, fleetSummary } from './layout';

function context(locale: PrintLocale): LayoutContext {
  let next = 0;
  return { width: 352, dotsPerMm: 8, locale, newId: () => `e${String(next++)}` };
}

function build(settings: unknown, locale: PrintLocale = 'en') {
  return battleship.build(settings, createRandom(1), context(locale));
}

function texts(elements: readonly DocElement[], name: string): string[] {
  return elements
    .filter((e): e is TextElement => e.type === 'text' && e.name === name)
    .map((e) => e.text);
}

describe('battleship', () => {
  it('has the standard fleets', () => {
    expect(fleetSummary(10)).toBe('1×5, 1×4, 2×3, 1×2');
    expect(fleetSummary(8)).toBe('1×4, 2×3, 1×2');
    for (const size of BATTLESHIP_SIZES) {
      const cells = FLEETS[size].reduce((sum, [count, length]) => sum + count * length, 0);
      expect(cells).toBeLessThan(size * size * 0.3);
    }
  });

  it.each(BATTLESHIP_SIZES)('prints two sheets with two labelled grids each (%s × %s)', (size) => {
    const built = build({ size });
    const { elements } = built.puzzle;
    expect(built.answers).toBeNull();
    expect(elements.filter((e) => e.type === 'shape' && e.name === 'Grid border')).toHaveLength(4);
    const letters = 'ABCDEFGHIJ'.slice(0, size).split('');
    const numbers = Array.from({ length: size }, (_, i) => String(i + 1));
    expect(texts(elements, 'Column letter')).toEqual([
      ...letters,
      ...letters,
      ...letters,
      ...letters,
    ]);
    expect(texts(elements, 'Row number')).toEqual([...numbers, ...numbers, ...numbers, ...numbers]);
    expect(texts(elements, 'Ship count')).toEqual(
      [...FLEETS[size], ...FLEETS[size]].map(([count]) => `${String(count)}×`),
    );
    const tears = elements.filter((e) => e.type === 'line' && e.dashed);
    expect(tears).toHaveLength(1);
    expect(built.label).toBe(`${String(size)} × ${String(size)}`);
  });

  it('puts the dashed tear line between the two sheets', () => {
    const { elements } = build({ size: 10 }).puzzle;
    const tear = elements.find((e) => e.type === 'line' && e.dashed);
    const captions = elements.filter(
      (e): e is TextElement =>
        e.type === 'text' && e.name === 'Caption' && e.text.includes('Player'),
    );
    expect(captions.map((c) => c.text)).toEqual(['Player 1', 'Player 2']);
    const [first, second] = captions;
    expect(first && tear && second).toBeTruthy();
    if (first && tear && second) {
      expect(first.y).toBeLessThan(tear.y);
      expect(tear.y).toBeLessThan(second.y);
    }
  });

  it('prints Spelare 1 and 2 in Swedish', () => {
    const { elements } = build({ size: 8 }, 'sv').puzzle;
    expect(texts(elements, 'Caption')).toContain('Spelare 1');
    expect(texts(elements, 'Caption')).toContain('Spelare 2');
  });

  it('keeps everything inside the width and under 500 elements when composed', () => {
    const { left, right } = horizontalExtent(build({ size: 10 }).puzzle);
    expect(left).toBeGreaterThanOrEqual(0);
    expect(right).toBeLessThanOrEqual(352);
    const result = composePuzzle({
      puzzle: battleship,
      settings: { size: 10 },
      code: 'K7Q2',
      heading: 'Battleship',
      footer: 'Good luck',
      printRules: true,
      answers: 'bottom',
      deviceLocale: 'en',
      printableWidthDots: 384,
      dotsPerMm: 8,
      part: 'puzzle',
      answersLink: null,
    });
    expect(documentContentSchema.safeParse(result.content).success).toBe(true);
    expect(result.content.elements.length).toBeLessThanOrEqual(500);
  });

  it('parses settings, is deterministic and builds fast', () => {
    expect(battleshipSettingsSchema.parse(undefined)).toEqual({ size: 10 });
    expect(battleshipSettingsSchema.parse({ size: 9 })).toEqual({ size: 10 });
    expect(build({ size: 8 })).toEqual(build({ size: 8 }));
    const start = performance.now();
    for (let i = 0; i < 20; i++) build({ size: 10 });
    expect((performance.now() - start) / 20).toBeLessThan(250);
  });

  it('has Swedish and English printed texts and prints the rules by default', () => {
    for (const locale of ['sv', 'en'] as const) {
      expect(battleshipDefinition.printedName(locale)).not.toBe('');
      expect(battleshipDefinition.rules(locale).text).not.toBe('');
    }
    expect(battleshipDefinition.rulesPrintedByDefault).toBe(true);
  });
});
