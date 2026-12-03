/** Helpers shared by the tests of the logic puzzle kinds (not used by the app). */
import { expect } from 'vitest';
import { documentContentSchema, type DocElement, type TextElement } from '../../document/schema';
import { seedFor } from '../code';
import { composePuzzle } from '../compose';
import { horizontalExtent } from '../layoutKit';
import { createRandom } from '../random';
import type { AnyPuzzle, ComposeInput, LayoutContext, PrintLocale, Random } from '../types';

const LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ';

/** Thirty valid-looking puzzle codes. */
export const CODES = Array.from({ length: 30 }, (_, i) =>
  [i, i * 3 + 1, i * 7 + 2, i * 5 + 3].map((n) => LETTERS.charAt(n % LETTERS.length)).join(''),
);

export function randomFor(kind: AnyPuzzle['kind'], code: string): Random {
  return createRandom(seedFor(kind, code));
}

export function contextFor(locale: PrintLocale = 'en'): LayoutContext {
  let next = 0;
  return {
    width: 352,
    dotsPerMm: 8,
    locale,
    newId: () => {
      next += 1;
      return `e${String(next)}`;
    },
  };
}

/** Average and slowest time in ms of `run` over the first 20 codes. */
export function timeOver(run: (code: string) => void): { average: number; slowest: number } {
  let total = 0;
  let slowest = 0;
  const codes = CODES.slice(0, 20);
  for (const code of codes) {
    const start = performance.now();
    run(code);
    const elapsed = performance.now() - start;
    total += elapsed;
    slowest = Math.max(slowest, elapsed);
  }
  return { average: total / codes.length, slowest };
}

export function composeFor(
  puzzle: AnyPuzzle,
  settings: unknown,
  patch: Partial<ComposeInput> = {},
) {
  return composePuzzle({
    puzzle,
    settings,
    code: 'K7Q2',
    heading: puzzle.printedName('en'),
    footer: '',
    printRules: true,
    answers: 'bottom',
    deviceLocale: 'en',
    printableWidthDots: 384,
    dotsPerMm: 8,
    part: 'puzzle',
    answersLink: null,
    ...patch,
  });
}

export function textsOf(elements: readonly DocElement[]): TextElement[] {
  return elements.filter((element): element is TextElement => element.type === 'text');
}

/** A composed strip with rules and answers at the bottom must parse and stay small. */
export function expectValidStrip(puzzle: AnyPuzzle, settings: unknown): void {
  const { content } = composeFor(puzzle, settings);
  expect(documentContentSchema.safeParse(content).success).toBe(true);
  expect(content.elements.length).toBeLessThanOrEqual(500);
}

/** Every element of a block lies inside the usable width. */
export function fitsWidth(elements: readonly DocElement[], width: number): boolean {
  const { left, right } = horizontalExtent({ elements: [...elements], height: 0 });
  return left >= 0 && right <= width;
}
