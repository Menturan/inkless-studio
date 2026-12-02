import { z } from '../../lib/zod';
import { toAnyPuzzle } from '../anyPuzzle';
import { randomInt } from '../random';
import type { PrintLocale, PuzzleDefinition } from '../types';
import { DOT_AMOUNTS } from './dots';
import { dotGeometry, dotToDotAnswersBlock, dotToDotPuzzleBlock } from './layout';
import type { DotPicture } from './picture';
import { DOT_PICTURES } from './pictures';

export const dotToDotSettingsSchema = z
  .object({
    /** 'random' or a picture id; an unknown id counts as random. */
    picture: z.string().catch('random'),
    dots: z.enum(DOT_AMOUNTS).catch('some'),
  })
  .catch({ picture: 'random', dots: 'some' });
export type DotToDotSettings = z.infer<typeof dotToDotSettingsSchema>;

export function pictureById(id: string): DotPicture | undefined {
  return DOT_PICTURES.find((picture) => picture.id === id);
}

const DOTS_LABEL: Record<PrintLocale, string> = { sv: 'prickar', en: 'dots' };

export const dotToDotDefinition: PuzzleDefinition<DotToDotSettings> = {
  kind: 'dot-to-dot',
  group: 'kids',
  name: 'Dot to dot',
  blurb: 'Draw lines from 1 upwards',
  howTo:
    'Draw a line from dot 1 to dot 2, then 3, and so on in number order. Finish by joining the last dot back to dot 1 to reveal the picture.',
  printedName: (locale) => (locale === 'sv' ? 'Prick till prick' : 'Dot to dot'),
  rules: (locale) => ({
    text:
      locale === 'sv'
        ? 'Dra ett streck från prick 1 till 2, sedan 3 och så vidare. Dra sista pricken tillbaka till 1.'
        : 'Draw a line from dot 1 to 2, then 3 and so on. Join the last dot back to 1.',
  }),
  rulesPrintedByDefault: false,
  hasAnswers: true,
  settingsSchema: dotToDotSettingsSchema,
  defaultSettings: { picture: 'random', dots: 'some' },
  printLocale: (_settings, deviceLocale) => deviceLocale,
  build: (settings, random, context) => {
    const chosen = pictureById(settings.picture);
    // Draw from the sequence only when needed, so a fixed picture leaves it untouched.
    const picture =
      chosen ?? DOT_PICTURES[randomInt(random, 0, DOT_PICTURES.length - 1)] ?? DOT_PICTURES[0];
    if (picture === undefined) throw new Error('No dot-to-dot pictures');
    const geometry = dotGeometry(picture, settings.dots, context.width);
    return {
      puzzle: dotToDotPuzzleBlock(context, geometry),
      answers: dotToDotAnswersBlock(context, geometry),
      label: `${String(geometry.dots.length)} ${DOTS_LABEL[context.locale]}`,
      notes: [],
    };
  },
};

export const dotToDot = toAnyPuzzle(dotToDotDefinition);
