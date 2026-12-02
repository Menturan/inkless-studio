import { seedFor } from '../code';
import { createRandom } from '../random';
import type { LayoutContext, PrintLocale, PuzzleKind, Random } from '../types';

const LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ';

/** Thirty fixed puzzle codes for tests. */
export const TEST_CODES = Array.from({ length: 30 }, (_, i) =>
  [i, i * 3 + 1, i * 7 + 2, i * 5 + 3].map((n) => LETTERS.charAt(n % LETTERS.length)).join(''),
);

export function randomFor(kind: PuzzleKind, code: string): Random {
  return createRandom(seedFor(kind, code));
}

export function contextFor(locale: PrintLocale): LayoutContext {
  let counter = 0;
  return {
    width: 352,
    dotsPerMm: 8,
    locale,
    newId: () => {
      counter += 1;
      return `e${String(counter)}`;
    },
  };
}
