import { z } from '../../lib/zod';
import { toAnyPuzzle } from '../anyPuzzle';
import type { PrintLocale, PuzzleDefinition } from '../types';
import { BINARY_LEVELS, BINARY_SIZES, generateBinary, type BinaryLevel } from './generate';
import { binaryAnswersBlock, binaryPuzzleBlock } from './layout';

export const binarySettingsSchema = z
  .object({
    size: z.union([z.literal(6), z.literal(8), z.literal(10)]).catch(8),
    level: z.enum(BINARY_LEVELS).catch('easy'),
  })
  .catch({ size: 8, level: 'easy' });
export type BinarySettings = z.infer<typeof binarySettingsSchema>;

export { BINARY_SIZES };

const LEVEL_NAMES: Record<PrintLocale, Record<BinaryLevel, string>> = {
  sv: { easy: 'Lätt', hard: 'Svår' },
  en: { easy: 'Easy', hard: 'Hard' },
};

export const binaryDefinition: PuzzleDefinition<BinarySettings> = {
  kind: 'binary',
  group: 'logic',
  name: 'Binary puzzle',
  blurb: 'Zeros and ones, by rules',
  howTo:
    'Fill every empty square with a 0 or a 1. No more than two equal digits may stand next to each other in a row or column, every row and column holds as many 0s as 1s, and no two rows or two columns are the same.',
  printedName: (locale) => (locale === 'sv' ? 'Binärt pussel' : 'Binary puzzle'),
  rules: (locale) => ({
    text:
      locale === 'sv'
        ? 'Fyll i varje ruta med 0 eller 1. Högst två lika siffror får stå bredvid varandra. Varje rad och kolumn har lika många 0 som 1. Inga två rader eller kolumner är identiska.'
        : 'Fill every square with 0 or 1. No more than two equal digits side by side. Every row and column has as many 0s as 1s. No two rows or columns are identical.',
  }),
  rulesPrintedByDefault: true,
  hasAnswers: true,
  settingsSchema: binarySettingsSchema,
  defaultSettings: { size: 8, level: 'easy' },
  printLocale: (_settings, deviceLocale) => deviceLocale,
  build: (settings, random, context) => {
    const puzzle = generateBinary(settings.size, settings.level, random);
    return {
      puzzle: binaryPuzzleBlock(context, puzzle),
      answers: binaryAnswersBlock(context, puzzle),
      label: `${String(settings.size)} × ${String(settings.size)} · ${LEVEL_NAMES[context.locale][settings.level]}`,
      notes: [],
    };
  },
};

export const binary = toAnyPuzzle(binaryDefinition);
