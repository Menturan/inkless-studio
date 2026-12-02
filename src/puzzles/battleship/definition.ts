import { z } from '../../lib/zod';
import { toAnyPuzzle } from '../anyPuzzle';
import type { PuzzleDefinition } from '../types';
import { battleshipBlock } from './layout';

export const battleshipSettingsSchema = z
  .object({ size: z.union([z.literal(8), z.literal(10)]).catch(10) })
  .catch({ size: 10 });
export type BattleshipSettings = z.infer<typeof battleshipSettingsSchema>;

export const battleshipDefinition: PuzzleDefinition<BattleshipSettings> = {
  kind: 'battleship',
  group: 'two-players',
  name: 'Battleship',
  blurb: 'Two sheets, one per player',
  howTo:
    'Each player draws their fleet on the top grid without letting ships touch, and keeps it secret. Take turns calling a square such as B7. The other player says hit or miss; mark the answer on your shots grid. Sink every ship of the other fleet to win.',
  printedName: (locale) => (locale === 'sv' ? 'Sänka skepp' : 'Battleship'),
  rules: (locale) => ({
    text:
      locale === 'sv'
        ? 'Rita ditt fartyg på översta rutnätet utan att de rör varandra och håll det hemligt. Turas om att ropa en ruta, till exempel B7. Motspelaren säger träff eller miss, och du markerar på dina skott. Sänk hela den andras flotta för att vinna.'
        : 'Draw your ships on the top grid without letting them touch, and keep it secret. Take turns calling a square, like B7. Your opponent says hit or miss; mark it on your shots grid. Sink the whole fleet to win.',
  }),
  rulesPrintedByDefault: true,
  hasAnswers: false,
  settingsSchema: battleshipSettingsSchema,
  defaultSettings: { size: 10 },
  printLocale: (_settings, deviceLocale) => deviceLocale,
  build: (settings, _random, context) => ({
    puzzle: battleshipBlock(context, settings.size),
    answers: null,
    label: `${String(settings.size)} × ${String(settings.size)}`,
    notes: [],
  }),
};

export const battleship = toAnyPuzzle(battleshipDefinition);
