import type { FontCategory, FontEntry } from './catalogue';

export const CATEGORY_ORDER: readonly FontCategory[] = [
  'sans',
  'serif',
  'handwriting',
  'display',
  'mono',
  'pixel',
];

export const CATEGORY_LABELS: Readonly<Record<FontCategory, string>> = {
  sans: 'Sans',
  serif: 'Serif',
  handwriting: 'Handwriting',
  display: 'Display',
  mono: 'Mono',
  pixel: 'Pixel',
};

export interface FontSection {
  /** `best` for the thermal paper section, otherwise the category. */
  id: 'best' | FontCategory;
  title: string;
  fonts: FontEntry[];
}

const byLabel = (a: FontEntry, b: FontEntry) => a.label.localeCompare(b.label, 'en');

/**
 * The picker's sections: the best fonts for thermal paper (in rank order) first, then one section
 * per category in a fixed order, each sorted by name. Empty sections are left out. Fonts in the
 * best section also appear in their category.
 */
export function sortedForPicker(fonts: readonly FontEntry[]): FontSection[] {
  const best = fonts
    .filter((font) => font.printRank !== null)
    .sort((a, b) => (a.printRank ?? 0) - (b.printRank ?? 0));
  const sections: FontSection[] = [{ id: 'best', title: 'Best on thermal paper', fonts: best }];
  for (const category of CATEGORY_ORDER) {
    sections.push({
      id: category,
      title: CATEGORY_LABELS[category],
      fonts: fonts.filter((font) => font.category === category).sort(byLabel),
    });
  }
  return sections.filter((section) => section.fonts.length > 0);
}

/** Fonts whose name or category (as shown) contains the query, ignoring case and spaces at the ends. */
export function searchFonts(fonts: readonly FontEntry[], query: string): FontEntry[] {
  const needle = query.trim().toLowerCase();
  if (needle === '') return [...fonts];
  return fonts.filter(
    (font) =>
      font.label.toLowerCase().includes(needle) ||
      CATEGORY_LABELS[font.category].toLowerCase().includes(needle),
  );
}
