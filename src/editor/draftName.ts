import type { DocumentContent } from '../document/schema';

const MAX_NAME_LENGTH = 100;

/**
 * The name suggested when a new design is kept. A name the user gave it (it differs from
 * `openedName`, the name it was opened with) is kept. Otherwise the first line of its first
 * visible text (bottom layer first), or its current name ("Strip 3", the template's name)
 * without text.
 */
export function suggestedDesignName(content: DocumentContent, openedName: string): string {
  if (content.name !== openedName) return content.name;
  for (const element of content.elements) {
    if (element.type !== 'text' || element.hidden) continue;
    const line = element.text
      .split('\n')
      .map((part) => part.trim())
      .find((part) => part !== '');
    if (line !== undefined) return line.slice(0, MAX_NAME_LENGTH);
  }
  return content.name;
}
