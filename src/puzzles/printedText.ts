import type { PrintLocale } from './types';

/** The strings the composer prints itself, in the print language. */
export interface PrintedText {
  howToPlay: string;
  answers: string;
  puzzle: string;
  /** Heading of a separate answers strip. */
  answersHeading: string;
}

const TEXT: Record<PrintLocale, PrintedText> = {
  sv: {
    howToPlay: 'SÅ HÄR SPELAR DU',
    answers: 'FACIT',
    puzzle: 'PUSSEL',
    answersHeading: 'Facit',
  },
  en: { howToPlay: 'HOW TO PLAY', answers: 'ANSWERS', puzzle: 'PUZZLE', answersHeading: 'Answers' },
};

export function printedText(locale: PrintLocale): PrintedText {
  return TEXT[locale];
}
