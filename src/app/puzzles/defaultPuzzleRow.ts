import { newPuzzleCode } from '../../puzzles/code';
import type { AnyPuzzle, PrintLocale } from '../../puzzles/types';
import { z } from '../../lib/zod';
import type { PuzzleRow } from '../../storage';
import { currentTemplateLocale } from '../../templates/locale';

/** Settings of a word puzzle carry the language of its words. */
const languageSettingsSchema = z.looseObject({ language: z.enum(['sv', 'en']) });

/** The settings a fresh row starts with: the kind's defaults, with the device's language if it has one. */
function initialSettings(puzzle: AnyPuzzle, deviceLocale: PrintLocale): unknown {
  const defaults = puzzle.defaultSettings();
  const withLanguage = languageSettingsSchema.safeParse(defaults);
  return withLanguage.success ? { ...withLanguage.data, language: deviceLocale } : defaults;
}

/** What a puzzle page shows before anything is stored for the kind. */
export function defaultPuzzleRow(puzzle: AnyPuzzle): PuzzleRow {
  const deviceLocale = currentTemplateLocale();
  const settings = initialSettings(puzzle, deviceLocale);
  return {
    kind: puzzle.kind,
    settings,
    heading: puzzle.printedName(puzzle.printLocale(settings, deviceLocale)),
    footer: '',
    printRules: puzzle.rulesPrintedByDefault,
    answers: puzzle.hasAnswers ? 'separate' : 'none',
    answersQr: false,
    code: newPuzzleCode(),
    printSettings: { darkness: 3, mode: '1bpp' },
  };
}
