import { describe, expect, it } from 'vitest';
import { documentContentSchema } from '../../document/schema';
import { seedFor } from '../code';
import { composePuzzle } from '../compose';
import { horizontalExtent } from '../layoutKit';
import { createRandom } from '../random';
import type { LayoutContext, PrintLocale } from '../types';
import { dotToDot, dotToDotDefinition, dotToDotSettingsSchema } from './definition';
import { DOT_AMOUNTS, DOT_COUNTS, pickDots, type DotAmount } from './dots';
import { discTouchesRect, dotGeometry, type Rect } from './layout';
import { DOT_PICTURES } from './pictures';

const LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
const CODES = Array.from({ length: 20 }, (_, i) =>
  [i, i * 3 + 1, i * 7 + 2, i * 5 + 3].map((n) => LETTERS.charAt(n % LETTERS.length)).join(''),
);

function context(locale: PrintLocale = 'en'): LayoutContext {
  let next = 0;
  return { width: 352, dotsPerMm: 8, locale, newId: () => `e${String(next++)}` };
}

function build(settings: unknown, code: string, locale: PrintLocale = 'en') {
  return dotToDot.build(settings, createRandom(seedFor('dot-to-dot', code)), context(locale));
}

function overlap(a: Rect, b: Rect): boolean {
  return a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
}

describe('dot-to-dot pictures', () => {
  it('has at least 15 pictures with unique ids and names in three languages', () => {
    expect(DOT_PICTURES.length).toBeGreaterThanOrEqual(15);
    expect(new Set(DOT_PICTURES.map((p) => p.id)).size).toBe(DOT_PICTURES.length);
    for (const picture of DOT_PICTURES) {
      expect(picture.name).not.toBe('');
      expect(picture.printedName.sv).not.toBe('');
      expect(picture.printedName.en).not.toBe('');
    }
  });

  it('keeps every point inside the 0..1 square and the outline densely sampled', () => {
    for (const picture of DOT_PICTURES) {
      expect(picture.outline.length).toBeGreaterThanOrEqual(60);
      for (const [x, y] of [...picture.outline, ...picture.details.flat()]) {
        expect(x).toBeGreaterThanOrEqual(0);
        expect(x).toBeLessThanOrEqual(1);
        expect(y).toBeGreaterThanOrEqual(0);
        expect(y).toBeLessThanOrEqual(1);
      }
    }
  });
});

describe('pickDots', () => {
  it('returns the wanted count, starting with the top point, in outline order', () => {
    for (const picture of DOT_PICTURES) {
      for (const count of [15, 30, 50]) {
        const dots = pickDots(picture.outline, count);
        expect(dots.length).toBe(count);
        expect(dots[0]).toEqual(picture.outline[0]);
        const positions = dots.map((dot) => picture.outline.findIndex((p) => p === dot));
        // Dots taken from the outline itself keep their order.
        const known = positions.filter((index) => index >= 0);
        expect(known).toEqual([...known].sort((a, b) => a - b));
      }
    }
  });
});

describe('dot placement', () => {
  it.each(DOT_AMOUNTS)('keeps numbers off dots, off each other and off details (%s)', (amount) => {
    for (const picture of DOT_PICTURES) {
      const g = dotGeometry(picture, amount, 352);
      expect(g.labels.length).toBe(g.dots.length);
      expect(g.dots.length).toBeGreaterThanOrEqual(amount === 'many' ? 30 : DOT_COUNTS[amount]);
      expect(g.dots.length).toBeLessThanOrEqual(DOT_COUNTS[amount]);
      g.labels.forEach((label, index) => {
        expect(label.text).toBe(String(index + 1));
        expect(label.fontSize).toBeGreaterThanOrEqual(14);
        expect(label.box.x).toBeGreaterThanOrEqual(0);
        expect(label.box.y).toBeGreaterThanOrEqual(0);
        expect(label.box.x + label.box.width).toBeLessThanOrEqual(g.width);
        expect(label.box.y + label.box.height).toBeLessThanOrEqual(g.height);
        for (const dot of g.dots) {
          expect(discTouchesRect(dot.x, dot.y, g.dotDiameter / 2, label.box)).toBe(false);
        }
        g.labels.slice(index + 1).forEach((other) => {
          expect(overlap(label.box, other.box)).toBe(false);
        });
        for (const stroke of g.details) {
          for (const point of stroke) {
            expect(discTouchesRect(point.x, point.y, 1.5, label.box)).toBe(false);
          }
        }
      });
    }
  });

  it('puts each number next to its own dot', () => {
    for (const picture of DOT_PICTURES) {
      const g = dotGeometry(picture, 'some', 352);
      g.labels.forEach((label, index) => {
        const dot = g.dots[index];
        if (dot === undefined) throw new Error('missing dot');
        const cx = label.box.x + label.box.width / 2;
        const cy = label.box.y + label.box.height / 2;
        expect(Math.hypot(cx - dot.x, cy - dot.y)).toBeLessThan(40);
      });
    }
  });
});

describe('dot-to-dot kind', () => {
  it('uses the chosen picture and amount, deterministically', () => {
    const a = build({ picture: 'cat', dots: 'few' }, 'K7Q2');
    expect(build({ picture: 'cat', dots: 'few' }, 'K7Q2')).toEqual(a);
    expect(a.puzzle.elements.filter((e) => e.type === 'shape' && e.name === 'Dot')).toHaveLength(
      15,
    );
    expect(a.label).toBe('15 dots');
    expect(build({ picture: 'cat', dots: 'few' }, 'K7Q2', 'sv').label).toBe('15 prickar');
  });

  it('draws a random picture for a code and varies it across codes; unknown ids count as random', () => {
    const shapes = new Set(
      CODES.map((code) => build({ picture: 'random', dots: 'some' }, code).puzzle.elements.length),
    );
    expect(shapes.size).toBeGreaterThan(1);
    expect(dotToDotSettingsSchema.parse({ picture: 7, dots: 'lots' })).toEqual({
      picture: 'random',
      dots: 'some',
    });
    expect(build({ picture: 'nope', dots: 'some' }, 'AAAA').puzzle.elements.length).toBeGreaterThan(
      0,
    );
  });

  it('answers draw the finished outline without numbers', () => {
    const built = build({ picture: 'star', dots: 'some' }, 'K7Q2');
    expect(built.answers).not.toBeNull();
    const kinds = (built.answers?.elements ?? []).map((e) => e.type);
    expect(kinds).not.toContain('text');
    expect(kinds).toContain('symbol');
  });

  it('keeps blocks inside the width so the composer centres them', () => {
    for (const picture of DOT_PICTURES) {
      const built = build({ picture: picture.id, dots: 'many' }, 'K7Q2');
      for (const block of [built.puzzle, built.answers]) {
        if (block === null) continue;
        const { left, right } = horizontalExtent(block);
        expect(left).toBeGreaterThanOrEqual(0);
        expect(right).toBeLessThanOrEqual(352);
      }
    }
  });

  it('builds fast', () => {
    for (const dots of DOT_AMOUNTS) {
      let total = 0;
      let slowest = 0;
      for (const code of CODES) {
        const start = performance.now();
        build({ picture: 'random', dots }, code);
        const elapsed = performance.now() - start;
        total += elapsed;
        slowest = Math.max(slowest, elapsed);
      }
      expect(total / CODES.length).toBeLessThan(250);
      expect(slowest).toBeLessThan(1000);
    }
  });

  it('composes into a valid strip of at most 500 elements, answers at the bottom included', () => {
    let most = 0;
    for (const picture of DOT_PICTURES) {
      for (const dots of DOT_AMOUNTS as readonly DotAmount[]) {
        const result = composePuzzle({
          puzzle: dotToDot,
          settings: { picture: picture.id, dots },
          code: 'K7Q2',
          heading: 'Dot to dot',
          footer: 'Have fun',
          printRules: true,
          answers: 'bottom',
          deviceLocale: 'en',
          printableWidthDots: 384,
          dotsPerMm: 8,
          part: 'puzzle',
          answersLink: null,
        });
        expect(documentContentSchema.safeParse(result.content).success).toBe(true);
        most = Math.max(most, result.content.elements.length);
      }
    }
    expect(most).toBeLessThanOrEqual(500);
  });

  it('has Swedish and English printed texts', () => {
    for (const locale of ['sv', 'en'] as const) {
      expect(dotToDotDefinition.printedName(locale)).not.toBe('');
      expect(dotToDotDefinition.rules(locale).text).not.toBe('');
    }
    expect(dotToDotDefinition.printedName('sv')).not.toBe(dotToDotDefinition.printedName('en'));
  });
});
