import type { PrintLocale } from '../types';

export const MAX_MESSAGE_LENGTH = 80;

const LATIN = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const ALPHABETS: Record<PrintLocale, string> = { sv: `${LATIN}ÅÄÖ`, en: LATIN };

/** The letters of the print language's alphabet, in order (Swedish ends with ÅÄÖ). */
export function alphabetFor(locale: PrintLocale): readonly string[] {
  return ALPHABETS[locale].split('');
}

export const SAMPLE_MESSAGES: Record<PrintLocale, string> = {
  sv: 'VI SES VID TRÄDET',
  en: 'MEET ME AT THE TREE',
};

/** A letter of the alphabet (gets a symbol and a blank line) or any other character (printed as is). */
export type Token = { kind: 'letter'; letter: string } | { kind: 'other'; text: string };

/** The message upper-cased and cut into words of tokens; spaces and line breaks separate words. */
export function tokenizeMessage(message: string, locale: PrintLocale): Token[][] {
  const alphabet = ALPHABETS[locale];
  const upper = message.toLocaleUpperCase(locale);
  const words: Token[][] = [];
  let current: Token[] = [];
  const endWord = (): void => {
    if (current.length > 0) words.push(current);
    current = [];
  };
  for (const character of upper) {
    if (/\s/u.test(character)) {
      endWord();
    } else if (alphabet.includes(character)) {
      current.push({ kind: 'letter', letter: character });
    } else {
      // Accented letters outside the alphabet (é, ü) count as their base letter.
      const base = character.normalize('NFD').replaceAll(/\p{M}/gu, '');
      if (base.length === 1 && LATIN.includes(base)) current.push({ kind: 'letter', letter: base });
      else current.push({ kind: 'other', text: character });
    }
  }
  endWord();
  return words;
}

/** The decoded message as plain text (what the answers show). */
export function plainMessage(words: readonly (readonly Token[])[]): string {
  return words
    .map((word) =>
      word.map((token) => (token.kind === 'letter' ? token.letter : token.text)).join(''),
    )
    .join(' ');
}
