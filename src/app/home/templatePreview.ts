import type { SymbolElement, Template } from '../../document/schema';

const PREVIEW_LINES = 3;

export interface PreviewText {
  text: string;
  fontFamily: string;
  bold: boolean;
}

/** The first lines of text on a template, with the font they are drawn in. */
export function previewTexts(template: Template): PreviewText[] {
  return template.content.elements
    .flatMap((element) =>
      element.type === 'text' && !element.hidden && element.text.trim() !== ''
        ? [
            {
              text: element.text.split('\n')[0] ?? '',
              fontFamily: element.fontFamily,
              bold: element.fontStyle.includes('bold'),
            },
          ]
        : [],
    )
    .slice(0, PREVIEW_LINES);
}

/** The first symbol on a template, if it has one. */
export function previewSymbol(template: Template): SymbolElement | undefined {
  return template.content.elements.find(
    (element): element is SymbolElement => element.type === 'symbol' && !element.hidden,
  );
}

/** Sizes of a card's preview in CSS px, shared by the card and the height it needs. */
export const PREVIEW_SIZES = {
  padding: 10,
  gap: 3,
  firstLine: 13,
  otherLine: 10,
  lineHeight: 1.15,
  symbol: 22,
  qr: 32,
} as const;

/** The height in px a rectangular preview needs to show its symbol, lines and QR icon unclipped. */
export function previewContentHeight(template: Template): number {
  const lines = previewTexts(template).map(
    (_, index) =>
      (index === 0 ? PREVIEW_SIZES.firstLine : PREVIEW_SIZES.otherLine) * PREVIEW_SIZES.lineHeight,
  );
  const items = [
    ...(previewSymbol(template) === undefined ? [] : [PREVIEW_SIZES.symbol]),
    ...lines,
    ...(template.content.elements.some((element) => element.type === 'qr')
      ? [PREVIEW_SIZES.qr]
      : []),
  ];
  const gaps = Math.max(0, items.length - 1) * PREVIEW_SIZES.gap;
  return Math.ceil(
    items.reduce((sum, height) => sum + height, 0) + gaps + 2 * PREVIEW_SIZES.padding,
  );
}
