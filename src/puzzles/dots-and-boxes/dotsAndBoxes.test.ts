import { describe, expect, it } from 'vitest';
import { documentContentSchema } from '../../document/schema';
import { composePuzzle } from '../compose';
import { horizontalExtent } from '../layoutKit';
import { createRandom } from '../random';
import type { LayoutContext, PrintLocale } from '../types';
import { dotsAndBoxes, dotsAndBoxesDefinition, dotsAndBoxesSettingsSchema } from './definition';
import { DOTS_PER_SIDE, DOTS_SIZES, dotsGeometry } from './layout';

function context(): LayoutContext {
  let next = 0;
  return { width: 352, dotsPerMm: 8, locale: 'en', newId: () => `e${String(next++)}` };
}

function build(settings: unknown, locale: PrintLocale = 'en') {
  return dotsAndBoxes.build(settings, createRandom(1), { ...context(), locale });
}

describe('dots and boxes', () => {
  it('has 5 × 5, 7 × 7 and 9 × 9 dots', () => {
    expect(DOTS_PER_SIDE).toEqual({ small: 5, medium: 7, large: 9 });
  });

  it.each(DOTS_SIZES)('draws one big dot per grid point with generous spacing (%s)', (size) => {
    const built = build({ size });
    const count = DOTS_PER_SIDE[size];
    const [symbol] = built.puzzle.elements;
    if (symbol?.type !== 'symbol') throw new Error('expected a symbol');
    expect(symbol.mode).toBe('fill');
    expect(symbol.paths.join('').match(/M/g)).toHaveLength(count * count);
    const g = dotsGeometry(context(), size);
    expect(g.spacing).toBeGreaterThanOrEqual(40);
    const { left, right } = horizontalExtent(built.puzzle);
    expect(left).toBeGreaterThanOrEqual(0);
    expect(right).toBeLessThanOrEqual(352);
    expect(built.answers).toBeNull();
    expect(built.label).toBe(`${String(count)} × ${String(count)}`);
  });

  it('is deterministic and parses settings with a default', () => {
    expect(build({ size: 'large' })).toEqual(build({ size: 'large' }));
    expect(dotsAndBoxesSettingsSchema.parse({ size: 'huge' })).toEqual({ size: 'medium' });
    expect(dotsAndBoxesSettingsSchema.parse(undefined)).toEqual({ size: 'medium' });
  });

  it('composes into a valid strip with the rules, answers requested or not', () => {
    const result = composePuzzle({
      puzzle: dotsAndBoxes,
      settings: { size: 'large' },
      code: 'K7Q2',
      heading: 'Dots and boxes',
      footer: '',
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

  it('has Swedish and English printed texts, rules on by default and builds fast', () => {
    for (const locale of ['sv', 'en'] as const) {
      expect(dotsAndBoxesDefinition.printedName(locale)).not.toBe('');
      expect(dotsAndBoxesDefinition.rules(locale).text).not.toBe('');
    }
    expect(dotsAndBoxesDefinition.rulesPrintedByDefault).toBe(true);
    const start = performance.now();
    for (let i = 0; i < 20; i++) build({ size: 'large' });
    expect((performance.now() - start) / 20).toBeLessThan(250);
  });
});
