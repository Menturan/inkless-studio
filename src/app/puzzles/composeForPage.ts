import { composePuzzle } from '../../puzzles/compose';
import type { AnyPuzzle, ComposedPuzzle, PrintLocale } from '../../puzzles/types';
import type { PuzzleRow, PuzzleSnapshot } from '../../storage';
import { currentTemplateLocale } from '../../templates/locale';
import type { PrintGeometry } from '../print/buildPrintJob';
import { buildAnswersLink, type AnswersPayload } from './answersLink';

export const QR_TOO_LONG_NOTE =
  'Too much text for a QR code. Shorten your own text or words to get one.';

/** Whether the QR code for the answers can go on the puzzle part with these choices. */
function wantsAnswersQr(puzzle: AnyPuzzle, snapshot: PuzzleSnapshot): boolean {
  return snapshot.answersQr && puzzle.hasAnswers && snapshot.answers !== 'bottom';
}

/** Everything the row says about a puzzle, with the print language it is composed in. */
export function snapshotFromRow(row: PuzzleRow, locale: PrintLocale): PuzzleSnapshot {
  return {
    kind: row.kind,
    settings: row.settings,
    heading: row.heading,
    footer: row.footer,
    printRules: row.printRules,
    answers: row.answers,
    answersQr: row.answersQr,
    code: row.code,
    locale,
  };
}

/** What a print of a puzzle opened from a printed link records: a plain copy for the reader. */
export function snapshotFromPayload(puzzle: AnyPuzzle, payload: AnswersPayload): PuzzleSnapshot {
  return {
    kind: puzzle.kind,
    settings: payload.settings,
    heading: payload.heading,
    footer: '',
    printRules: puzzle.rulesPrintedByDefault,
    answers: 'none',
    answersQr: false,
    code: payload.code,
    locale: payload.locale,
  };
}

/** Composes one part of a puzzle from its snapshot, in the snapshot's print language. */
export function composeSnapshot(
  puzzle: AnyPuzzle,
  snapshot: PuzzleSnapshot,
  geometry: PrintGeometry,
  part: 'puzzle' | 'answers',
): ComposedPuzzle {
  const wanted = part === 'puzzle' && wantsAnswersQr(puzzle, snapshot);
  const answersLink = wanted
    ? buildAnswersLink(puzzle.kind, {
        code: snapshot.code,
        locale: snapshot.locale,
        heading: snapshot.heading,
        settings: snapshot.settings,
      })
    : null;
  const composed = composePuzzle({
    puzzle,
    settings: snapshot.settings,
    code: snapshot.code,
    heading: snapshot.heading,
    footer: snapshot.footer,
    printRules: snapshot.printRules,
    answers: snapshot.answers,
    deviceLocale: snapshot.locale,
    printableWidthDots: geometry.printableWidthDots,
    dotsPerMm: geometry.dotsPerMm,
    part,
    answersLink,
  });
  return wanted && answersLink === null
    ? { ...composed, notes: [...composed.notes, QR_TOO_LONG_NOTE] }
    : composed;
}

/** Composes one part of the puzzle from the page's row, in this device's language. */
export function composeRow(
  puzzle: AnyPuzzle,
  row: PuzzleRow,
  geometry: PrintGeometry,
  part: 'puzzle' | 'answers',
): ComposedPuzzle {
  return composeSnapshot(puzzle, snapshotFromRow(row, currentTemplateLocale()), geometry, part);
}

/** One part of a puzzle opened from a printed link; the puzzle part is a plain copy for the reader. */
export function composePayload(
  puzzle: AnyPuzzle,
  payload: AnswersPayload,
  geometry: PrintGeometry,
  part: 'puzzle' | 'answers',
): ComposedPuzzle {
  return composeSnapshot(puzzle, snapshotFromPayload(puzzle, payload), geometry, part);
}
