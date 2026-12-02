import { z } from '../../lib/zod';
import { toAnyPuzzle } from '../anyPuzzle';
import type { PrintLocale, PuzzleDefinition } from '../types';
import { FUTOSHIKI_LEVELS, generateFutoshiki, type FutoshikiLevel } from './generate';
import { futoshikiAnswersBlock, futoshikiPuzzleBlock } from './layout';

export const futoshikiSettingsSchema = z
  .object({
    size: z.union([z.literal(4), z.literal(5), z.literal(6)]).catch(5),
    level: z.enum(FUTOSHIKI_LEVELS).catch('medium'),
  })
  .catch({ size: 5, level: 'medium' });
export type FutoshikiSettings = z.infer<typeof futoshikiSettingsSchema>;

const LEVEL_NAMES: Record<PrintLocale, Record<FutoshikiLevel, string>> = {
  sv: { easy: 'Lätt', medium: 'Medel', hard: 'Svår' },
  en: { easy: 'Easy', medium: 'Medium', hard: 'Hard' },
};

export const futoshikiDefinition: PuzzleDefinition<FutoshikiSettings> = {
  kind: 'futoshiki',
  group: 'logic',
  name: 'Futoshiki',
  blurb: 'Sudoku with < and >',
  howTo:
    'Fill the grid so every row and column holds each digit from 1 to the grid size once. The signs between two cells point at the smaller one: the cell at the pointed end is lower than the cell at the open end.',
  printedName: () => 'Futoshiki',
  rules: (locale) => ({
    text:
      locale === 'sv'
        ? 'Fyll rutnätet så att varje rad och kolumn innehåller siffrorna från 1 till rutnätets storlek en gång vardera. Tecknen mellan två rutor pekar mot den lägre: rutan vid spetsen har en lägre siffra än rutan vid den öppna sidan.'
        : 'Fill the grid so every row and column holds each digit from 1 up to the grid size once. The signs between two cells point at the smaller one: the cell at the pointed end holds a lower digit than the cell at the open end.',
  }),
  rulesPrintedByDefault: true,
  hasAnswers: true,
  settingsSchema: futoshikiSettingsSchema,
  defaultSettings: { size: 5, level: 'medium' },
  printLocale: (_settings, deviceLocale) => deviceLocale,
  build: (settings, random, context) => {
    const puzzle = generateFutoshiki(settings.size, settings.level, random);
    return {
      puzzle: futoshikiPuzzleBlock(context, puzzle),
      answers: futoshikiAnswersBlock(context, puzzle),
      label: `${String(settings.size)} × ${String(settings.size)} · ${LEVEL_NAMES[context.locale][settings.level]}`,
      notes: [],
    };
  },
};

export const futoshiki = toAnyPuzzle(futoshikiDefinition);
