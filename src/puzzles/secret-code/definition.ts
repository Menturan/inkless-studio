import { z } from '../../lib/zod';
import { toAnyPuzzle } from '../anyPuzzle';
import type { PrintLocale, PuzzleDefinition } from '../types';
import { SYMBOL_SETS, createCipher, secretCodeBlocks, type SymbolSet } from './layout';
import { MAX_MESSAGE_LENGTH, SAMPLE_MESSAGES, tokenizeMessage } from './text';

export const secretCodeSettingsSchema = z
  .object({
    /** Empty means "use the sample message of the print language". */
    message: z
      .string()
      .transform((text) => text.slice(0, MAX_MESSAGE_LENGTH))
      .catch(''),
    symbols: z.enum(SYMBOL_SETS).catch('shapes'),
  })
  .catch({ message: '', symbols: 'shapes' });
export type SecretCodeSettings = z.infer<typeof secretCodeSettingsSchema>;

const SET_NAMES: Record<PrintLocale, Record<SymbolSet, string>> = {
  sv: { shapes: 'Former', numbers: 'Siffror', morse: 'Morse' },
  en: { shapes: 'Shapes', numbers: 'Numbers', morse: 'Morse' },
};

export const secretCodeDefinition: PuzzleDefinition<SecretCodeSettings> = {
  kind: 'secret-code',
  group: 'kids',
  name: 'Secret code',
  blurb: 'Crack the message with the key',
  howTo:
    'Every letter of the message is hidden behind a symbol. Look each symbol up in the key and write its letter on the line below it.',
  printedName: (locale) => (locale === 'sv' ? 'Hemlig kod' : 'Secret code'),
  rules: (locale) => ({
    text:
      locale === 'sv'
        ? 'Slå upp varje tecken i nyckeln och skriv bokstaven på strecket under.'
        : 'Look up each symbol in the key and write its letter on the line under it.',
  }),
  rulesPrintedByDefault: true,
  hasAnswers: true,
  settingsSchema: secretCodeSettingsSchema,
  defaultSettings: { message: '', symbols: 'shapes' },
  printLocale: (_settings, deviceLocale) => deviceLocale,
  build: (settings, random, context) => {
    const message =
      settings.message.trim() === '' ? SAMPLE_MESSAGES[context.locale] : settings.message;
    const words = tokenizeMessage(message, context.locale);
    const cipher = createCipher(settings.symbols, context.locale, random);
    const { puzzle, answers, split } = secretCodeBlocks(
      context,
      words,
      cipher,
      context.locale === 'sv' ? 'Nyckel' : 'Key',
    );
    const notes = split ? ['A long word is split across two lines.'] : [];
    return {
      puzzle,
      answers,
      label: SET_NAMES[context.locale][settings.symbols],
      notes,
    };
  },
};

export const secretCode = toAnyPuzzle(secretCodeDefinition);
