import { composePuzzle } from '../../puzzles/compose';
import type { AnyPuzzle, ComposedPuzzle } from '../../puzzles/types';
import type { PuzzleRow } from '../../storage';
import { currentTemplateLocale } from '../../templates/locale';
import type { PrintGeometry } from '../print/buildPrintJob';
import { buildAnswersLink, type AnswersPayload } from './answersLink';

export const QR_TOO_LONG_NOTE =
  'Too much text for a QR code. Shorten your own text or words to get one.';

/** Whether the QR code for the answers can go on the puzzle part with these choices. */
function wantsAnswersQr(puzzle: AnyPuzzle, row: PuzzleRow): boolean {
  return row.answersQr && puzzle.hasAnswers && row.answers !== 'bottom';
}

/** Composes one part of the puzzle from the page's row. */
export function composeRow(
  puzzle: AnyPuzzle,
  row: PuzzleRow,
  geometry: PrintGeometry,
  part: 'puzzle' | 'answers',
): ComposedPuzzle {
  const deviceLocale = currentTemplateLocale();
  const wanted = part === 'puzzle' && wantsAnswersQr(puzzle, row);
  const answersLink = wanted
    ? buildAnswersLink(puzzle.kind, {
        code: row.code,
        locale: deviceLocale,
        heading: row.heading,
        settings: row.settings,
      })
    : null;
  const composed = composePuzzle({
    puzzle,
    settings: row.settings,
    code: row.code,
    heading: row.heading,
    footer: row.footer,
    printRules: row.printRules,
    answers: row.answers,
    deviceLocale,
    printableWidthDots: geometry.printableWidthDots,
    dotsPerMm: geometry.dotsPerMm,
    part,
    answersLink,
  });
  return wanted && answersLink === null
    ? { ...composed, notes: [...composed.notes, QR_TOO_LONG_NOTE] }
    : composed;
}

/** One part of a puzzle opened from a printed link; the puzzle part is a plain copy for the reader. */
export function composePayload(
  puzzle: AnyPuzzle,
  payload: AnswersPayload,
  geometry: PrintGeometry,
  part: 'puzzle' | 'answers',
): ComposedPuzzle {
  return composePuzzle({
    puzzle,
    settings: payload.settings,
    code: payload.code,
    heading: payload.heading,
    footer: '',
    printRules: puzzle.rulesPrintedByDefault,
    answers: 'none',
    deviceLocale: payload.locale,
    printableWidthDots: geometry.printableWidthDots,
    dotsPerMm: geometry.dotsPerMm,
    part,
    answersLink: null,
  });
}
