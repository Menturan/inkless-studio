import { z } from '../../lib/zod';
import { toAnyPuzzle } from '../anyPuzzle';
import type { PuzzleDefinition } from '../types';
import { DOTS_PER_SIDE, DOTS_SIZES, dotsAndBoxesBlock } from './layout';

export const dotsAndBoxesSettingsSchema = z
  .object({ size: z.enum(DOTS_SIZES).catch('medium') })
  .catch({ size: 'medium' });
export type DotsAndBoxesSettings = z.infer<typeof dotsAndBoxesSettingsSchema>;

export const dotsAndBoxesDefinition: PuzzleDefinition<DotsAndBoxesSettings> = {
  kind: 'dots-and-boxes',
  group: 'two-players',
  name: 'Dots and boxes',
  blurb: 'Close a box to take it',
  howTo:
    'Take turns joining two neighbouring dots with a line. Whoever draws the fourth side of a box writes their initial in it and goes again. The player with the most boxes wins.',
  printedName: (locale) => (locale === 'sv' ? 'Prickar och rutor' : 'Dots and boxes'),
  rules: (locale) => ({
    text:
      locale === 'sv'
        ? 'Turas om att dra ett streck mellan två prickar bredvid varandra. Sluter du en ruta skriver du din bokstav i den och får dra igen. Flest rutor vinner.'
        : 'Take turns joining two neighbouring dots. Close a box and write your initial in it, then go again. Most boxes wins.',
  }),
  rulesPrintedByDefault: true,
  hasAnswers: false,
  settingsSchema: dotsAndBoxesSettingsSchema,
  defaultSettings: { size: 'medium' },
  printLocale: (_settings, deviceLocale) => deviceLocale,
  build: (settings, _random, context) => {
    const count = DOTS_PER_SIDE[settings.size];
    return {
      puzzle: dotsAndBoxesBlock(context, settings.size),
      answers: null,
      label: `${String(count)} × ${String(count)}`,
      notes: [],
    };
  },
};

export const dotsAndBoxes = toAnyPuzzle(dotsAndBoxesDefinition);
