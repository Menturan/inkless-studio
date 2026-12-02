import { z } from '../../lib/zod';
import { toAnyPuzzle } from '../anyPuzzle';
import type { PrintLocale, PuzzleDefinition } from '../types';
import {
  SLITHERLINK_LEVELS,
  SLITHERLINK_SIZES,
  SIZE_DIMENSIONS,
  generateSlitherlink,
  type SlitherlinkLevel,
} from './generate';
import { slitherlinkAnswersBlock, slitherlinkPuzzleBlock } from './layout';

export const slitherlinkSettingsSchema = z
  .object({
    size: z.enum(SLITHERLINK_SIZES).catch('7x7'),
    level: z.enum(SLITHERLINK_LEVELS).catch('easy'),
  })
  .catch({ size: '7x7', level: 'easy' });
export type SlitherlinkSettings = z.infer<typeof slitherlinkSettingsSchema>;

const LEVEL_NAMES: Record<PrintLocale, Record<SlitherlinkLevel, string>> = {
  sv: { easy: 'Lätt', hard: 'Svår' },
  en: { easy: 'Easy', hard: 'Hard' },
};

export const slitherlinkDefinition: PuzzleDefinition<SlitherlinkSettings> = {
  kind: 'slitherlink',
  group: 'logic',
  name: 'Slitherlink',
  blurb: 'One closed loop on the dots',
  howTo:
    'Draw lines between neighbouring dots to make one single closed loop that never crosses or branches. A number tells how many of the four sides of its square the loop uses.',
  printedName: () => 'Slitherlink',
  rules: (locale) => ({
    text:
      locale === 'sv'
        ? 'Dra streck mellan prickarna så att de bildar en enda sluten slinga som varken korsar sig själv eller grenar sig. Siffran i en ruta visar hur många av rutans fyra sidor som slingan använder.'
        : 'Draw lines between the dots to make one single closed loop that never crosses or branches. A number tells how many of the four sides of its square the loop uses.',
  }),
  rulesPrintedByDefault: true,
  hasAnswers: true,
  settingsSchema: slitherlinkSettingsSchema,
  defaultSettings: { size: '7x7', level: 'easy' },
  printLocale: (_settings, deviceLocale) => deviceLocale,
  build: (settings, random, context) => {
    const puzzle = generateSlitherlink(settings.size, settings.level, random);
    const { cols, rows } = SIZE_DIMENSIONS[settings.size];
    return {
      puzzle: slitherlinkPuzzleBlock(context, puzzle),
      answers: slitherlinkAnswersBlock(context, puzzle),
      label: `${String(cols)} × ${String(rows)} · ${LEVEL_NAMES[context.locale][settings.level]}`,
      notes: [],
    };
  },
};

export const slitherlink = toAnyPuzzle(slitherlinkDefinition);
