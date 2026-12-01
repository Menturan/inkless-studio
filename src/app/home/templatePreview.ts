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
