import { ICON_CATEGORIES } from './categories';
import type { EmojiEntry, IconEntry } from './types';

/**
 * Tabler categories in chip order. Without a search, "All" lists these first, so the picker opens
 * on food, home and signs instead of the alphabetical start of the set (adjustments, alarms…).
 */
const BROWSE_ORDER: readonly string[] = ICON_CATEGORIES.flatMap(
  (category) => category.tabler ?? [],
);

function browseRank(icon: IconEntry): number {
  const index = BROWSE_ORDER.indexOf(icon.category);
  return index === -1 ? BROWSE_ORDER.length : index;
}

function words(query: string): string[] {
  return query.toLowerCase().split(/\s+/).filter(Boolean);
}

/**
 * Icons whose name or tags contain every word of the query (case-insensitive), best first:
 * name matches before tag-only matches, an exact name before the rest.
 */
export function filterIcons(
  icons: readonly IconEntry[],
  query: string,
  categoryId: string,
  filledOnly: boolean,
): IconEntry[] {
  const category = ICON_CATEGORIES.find((candidate) => candidate.id === categoryId);
  const allowed = category?.tabler ?? null;
  const terms = words(query);
  const phrase = terms.join('-');
  const scored: { icon: IconEntry; rank: number }[] = [];
  for (const icon of icons) {
    if (filledOnly && !icon.hasFilled) continue;
    if (allowed !== null && !allowed.includes(icon.category)) continue;
    if (!terms.every((term) => icon.search.includes(term))) continue;
    const nameText = icon.name.replaceAll('-', ' ');
    const rank =
      terms.length === 0
        ? allowed === null
          ? browseRank(icon)
          : 0
        : icon.name === phrase
          ? 0
          : terms.every((term) => nameText.includes(term))
            ? 1
            : 2;
    scored.push({ icon, rank });
  }
  // Array.prototype.sort is stable, so the catalogue's own order holds within a rank.
  return scored.sort((a, b) => a.rank - b.rank).map((entry) => entry.icon);
}

export function filterEmoji(
  emoji: readonly EmojiEntry[],
  query: string,
  group: number | null,
): EmojiEntry[] {
  const terms = words(query);
  return emoji.filter(
    (entry) =>
      (group === null || entry.group === group) &&
      terms.every((term) => entry.search.includes(term)),
  );
}
