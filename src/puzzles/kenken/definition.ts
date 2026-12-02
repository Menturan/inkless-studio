import { z } from '../../lib/zod';
import { toAnyPuzzle } from '../anyPuzzle';
import type { PuzzleDefinition } from '../types';
import { KENKEN_OPERATIONS, generateKenken } from './generate';
import { kenkenAnswersBlock, kenkenPuzzleBlock } from './layout';

const sizeSchema = z.union([z.literal(4), z.literal(5), z.literal(6)]);

export const kenkenSettingsSchema = z
  .object({
    size: sizeSchema.catch(5),
    operations: z.enum(KENKEN_OPERATIONS).catch('addsub'),
  })
  .catch({ size: 5, operations: 'addsub' });
export type KenkenSettings = z.infer<typeof kenkenSettingsSchema>;

export const kenkenDefinition: PuzzleDefinition<KenkenSettings> = {
  kind: 'kenken',
  group: 'logic',
  name: 'KenKen',
  blurb: 'Sums and products in cages',
  howTo:
    'Fill the grid so every row and every column holds each digit from 1 to the grid size once. The digits in a heavy-outlined cage must reach its target with the sign shown: add, subtract, multiply or divide (for subtract and divide the order does not matter). A cage with a single number is that digit.',
  printedName: () => 'KenKen',
  rules: (locale) => ({
    text:
      locale === 'sv'
        ? 'Fyll rutnätet så att varje rad och kolumn innehåller siffrorna från 1 till rutnätets storlek en gång vardera. Siffrorna i en ruta med tjock ram ska ge målet med räknesättet som står där: plus, minus, gånger eller delat med (för minus och delat spelar ordningen ingen roll). En ruta med bara ett tal är den siffran.'
        : 'Fill the grid so every row and column holds each digit from 1 up to the grid size once. The digits in a heavy-outlined cage must reach its target with the sign shown: add, subtract, multiply or divide (for subtract and divide the order does not matter). A cage with just a number is that digit.',
  }),
  rulesPrintedByDefault: true,
  hasAnswers: true,
  settingsSchema: kenkenSettingsSchema,
  defaultSettings: { size: 5, operations: 'addsub' },
  printLocale: (_settings, deviceLocale) => deviceLocale,
  build: (settings, random, context) => {
    const puzzle = generateKenken(settings.size, settings.operations, random);
    return {
      puzzle: kenkenPuzzleBlock(context, puzzle),
      answers: kenkenAnswersBlock(context, puzzle),
      label: `${String(settings.size)} × ${String(settings.size)}`,
      notes: [],
    };
  },
};

export const kenken = toAnyPuzzle(kenkenDefinition);
