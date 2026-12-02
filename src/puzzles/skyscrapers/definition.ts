import { z } from '../../lib/zod';
import { toAnyPuzzle } from '../anyPuzzle';
import type { PrintLocale, PuzzleDefinition } from '../types';
import { SKYSCRAPER_LEVELS, generateSkyscrapers, type SkyscraperLevel } from './generate';
import { skyscrapersAnswersBlock, skyscrapersPuzzleBlock } from './layout';

export const skyscrapersSettingsSchema = z
  .object({
    size: z.union([z.literal(4), z.literal(5), z.literal(6)]).catch(5),
    level: z.enum(SKYSCRAPER_LEVELS).catch('easy'),
  })
  .catch({ size: 5, level: 'easy' });
export type SkyscrapersSettings = z.infer<typeof skyscrapersSettingsSchema>;

const LEVEL_NAMES: Record<PrintLocale, Record<SkyscraperLevel, string>> = {
  sv: { easy: 'Lätt', hard: 'Svår' },
  en: { easy: 'Easy', hard: 'Hard' },
};

export const skyscrapersDefinition: PuzzleDefinition<SkyscrapersSettings> = {
  kind: 'skyscrapers',
  group: 'logic',
  name: 'Skyscrapers',
  blurb: 'Heights seen from the edge',
  howTo:
    'Put a building of height 1 to the grid size in every cell, once per row and column. A number outside the grid says how many buildings you see looking along that row or column from there: taller buildings hide shorter ones behind them.',
  printedName: (locale) => (locale === 'sv' ? 'Skyskrapor' : 'Skyscrapers'),
  rules: (locale) => ({
    text:
      locale === 'sv'
        ? 'Sätt en byggnad med höjd 1 till rutnätets storlek i varje ruta, en gång per rad och kolumn. Siffran utanför rutnätet visar hur många byggnader du ser längs raden eller kolumnen därifrån: höga byggnader döljer lägre bakom sig.'
        : 'Put a building of height 1 up to the grid size in every cell, once per row and column. A number outside the grid shows how many buildings you see along that row or column from there: tall buildings hide shorter ones behind them.',
  }),
  rulesPrintedByDefault: true,
  hasAnswers: true,
  settingsSchema: skyscrapersSettingsSchema,
  defaultSettings: { size: 5, level: 'easy' },
  printLocale: (_settings, deviceLocale) => deviceLocale,
  build: (settings, random, context) => {
    const puzzle = generateSkyscrapers(settings.size, settings.level, random);
    return {
      puzzle: skyscrapersPuzzleBlock(context, puzzle),
      answers: skyscrapersAnswersBlock(context, puzzle),
      label: `${String(settings.size)} × ${String(settings.size)} · ${LEVEL_NAMES[context.locale][settings.level]}`,
      notes: [],
    };
  },
};

export const skyscrapers = toAnyPuzzle(skyscrapersDefinition);
