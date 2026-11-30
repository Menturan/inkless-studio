import type { DocElement } from '../../document/schema';

/** The name a layer shows: a text layer with the default name shows its text. */
export function layerLabel(element: DocElement): string {
  if (element.type === 'text' && element.name === 'Text') {
    const firstLine = element.text.split('\n')[0]?.trim() ?? '';
    if (firstLine !== '') return firstLine.slice(0, 40);
  }
  return element.name;
}
