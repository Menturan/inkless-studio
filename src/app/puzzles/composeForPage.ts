import { composePuzzle } from '../../puzzles/compose';
import type { AnyPuzzle, ComposedPuzzle } from '../../puzzles/types';
import type { PuzzleRow } from '../../storage';
import { currentTemplateLocale } from '../../templates/locale';
import type { PrintGeometry } from '../print/buildPrintJob';

/** Composes one part of the puzzle from the page's row. */
export function composeRow(
  puzzle: AnyPuzzle,
  row: PuzzleRow,
  geometry: PrintGeometry,
  part: 'puzzle' | 'answers',
): ComposedPuzzle {
  return composePuzzle({
    puzzle,
    settings: row.settings,
    code: row.code,
    heading: row.heading,
    footer: row.footer,
    printRules: row.printRules,
    answers: row.answers,
    deviceLocale: currentTemplateLocale(),
    printableWidthDots: geometry.printableWidthDots,
    dotsPerMm: geometry.dotsPerMm,
    part,
  });
}
