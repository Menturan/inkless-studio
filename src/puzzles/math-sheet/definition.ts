import { z } from '../../lib/zod';
import { toAnyPuzzle } from '../anyPuzzle';
import type { PrintLocale, PuzzleDefinition } from '../types';
import { OPERATIONS, RANGES, generateProblems, type MathRange, type Operation } from './generate';
import { mathAnswersBlock, mathPuzzleBlock } from './layout';

const DEFAULT_OPERATIONS: Operation[] = ['add', 'sub'];

export const mathSheetSettingsSchema = z
  .object({
    /** At least one; kept in the fixed order + − × ÷. */
    operations: z
      .array(z.enum(OPERATIONS))
      .min(1)
      .transform((list) => OPERATIONS.filter((operation) => list.includes(operation)))
      .catch(DEFAULT_OPERATIONS),
    range: z.enum(RANGES).catch('to20'),
    count: z.union([z.literal(10), z.literal(20), z.literal(30)]).catch(20),
  })
  .catch({ operations: DEFAULT_OPERATIONS, range: 'to20', count: 20 });
export type MathSheetSettings = z.infer<typeof mathSheetSettingsSchema>;

const RANGE_LABELS: Record<PrintLocale, Record<MathRange, string>> = {
  sv: { to10: 'Upp till 10', to20: 'Upp till 20', to100: 'Upp till 100', tables: 'Tabeller' },
  en: { to10: 'To 10', to20: 'To 20', to100: 'To 100', tables: 'Times tables' },
};

export const mathSheetDefinition: PuzzleDefinition<MathSheetSettings> = {
  kind: 'math-sheet',
  group: 'kids',
  name: 'Math sheet',
  blurb: 'Plus, minus, times, divide',
  howTo:
    'Work out each sum and write the answer on the line. Subtraction never goes below zero and division always comes out even.',
  printedName: (locale) => (locale === 'sv' ? 'Matteblad' : 'Math sheet'),
  rules: (locale) => ({
    text:
      locale === 'sv'
        ? 'Räkna ut varje tal och skriv svaret på strecket.'
        : 'Work out each sum and write the answer on the line.',
  }),
  rulesPrintedByDefault: false,
  hasAnswers: true,
  settingsSchema: mathSheetSettingsSchema,
  defaultSettings: { operations: DEFAULT_OPERATIONS, range: 'to20', count: 20 },
  printLocale: (_settings, deviceLocale) => deviceLocale,
  build: (settings, random, context) => {
    const problems = generateProblems(settings.operations, settings.range, settings.count, random);
    return {
      puzzle: mathPuzzleBlock(context, problems),
      answers: mathAnswersBlock(context, problems),
      label: RANGE_LABELS[context.locale][settings.range],
      notes: [],
    };
  },
};

export const mathSheet = toAnyPuzzle(mathSheetDefinition);
