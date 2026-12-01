import { fontFamilyOrFallback } from './catalogue';

/** Black-and-white emoji font, used for every emoji in a text (the printer only prints black). */
export const EMOJI_FONT_FAMILY = 'Noto Emoji';

/**
 * The font list a canvas text is drawn with: the chosen family (or the default when it is not
 * in the catalogue), then the emoji font for characters the family lacks. Konva quotes each name.
 */
export function canvasFontFamily(family: string): string {
  return `${fontFamilyOrFallback(family)}, ${EMOJI_FONT_FAMILY}`;
}
