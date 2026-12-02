import { z } from '../../lib/zod';
import { toAnyPuzzle } from '../anyPuzzle';
import type { PuzzleDefinition } from '../types';
import { STAR_SIZES, generateStarBattle, starsFor } from './generate';
import { starBattleAnswersBlock, starBattlePuzzleBlock } from './layout';

export const starBattleSettingsSchema = z
  .object({
    size: z.union([z.literal(6), z.literal(8), z.literal(10)]).catch(8),
  })
  .catch({ size: 8 });
export type StarBattleSettings = z.infer<typeof starBattleSettingsSchema>;

export { STAR_SIZES };

export const starBattleDefinition: PuzzleDefinition<StarBattleSettings> = {
  kind: 'star-battle',
  group: 'logic',
  name: 'Star battle',
  blurb: 'A star in every row and area',
  howTo:
    'Place stars so that every row, every column and every area with a thick border holds the same number of stars (one, or two in the biggest grid). Stars never touch each other, not even diagonally.',
  printedName: (locale) => (locale === 'sv' ? 'Stjärnstrid' : 'Star battle'),
  rules: (locale) => ({
    text:
      locale === 'sv'
        ? 'Placera stjärnor så att varje rad, kolumn och område med tjock kant får lika många stjärnor (en, eller två i det största rutnätet). Stjärnor får aldrig röra varandra, inte ens diagonalt.'
        : 'Place stars so that every row, column and thick-bordered area holds the same number of stars (one, or two in the biggest grid). Stars never touch, not even diagonally.',
  }),
  rulesPrintedByDefault: true,
  hasAnswers: true,
  settingsSchema: starBattleSettingsSchema,
  defaultSettings: { size: 8 },
  printLocale: (_settings, deviceLocale) => deviceLocale,
  build: (settings, random, context) => {
    const puzzle = generateStarBattle(settings.size, random);
    const stars = starsFor(settings.size);
    const word =
      context.locale === 'sv'
        ? stars === 1
          ? 'stjärna'
          : 'stjärnor'
        : stars === 1
          ? 'star'
          : 'stars';
    return {
      puzzle: starBattlePuzzleBlock(context, puzzle),
      answers: starBattleAnswersBlock(context, puzzle),
      label: `${String(settings.size)} × ${String(settings.size)} · ${String(stars)} ${word}`,
      notes: [],
    };
  },
};

export const starBattle = toAnyPuzzle(starBattleDefinition);
