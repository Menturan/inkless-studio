/** The short list of icon categories shown as chips, mapped onto tabler's own categories. */
export interface IconCategory {
  id: string;
  label: string;
  /** Tabler categories it covers; `null` for "All". */
  tabler: readonly string[] | null;
}

export const ICON_CATEGORIES: readonly IconCategory[] = [
  { id: 'all', label: 'All', tabler: null },
  { id: 'food', label: 'Food', tabler: ['Food'] },
  { id: 'home', label: 'Home', tabler: ['Buildings', 'Laundry'] },
  { id: 'signs', label: 'Signs', tabler: ['Symbols', 'Badges', 'Gestures'] },
  { id: 'nature', label: 'Nature', tabler: ['Nature'] },
  { id: 'animals', label: 'Animals', tabler: ['Animals'] },
  { id: 'weather', label: 'Weather', tabler: ['Weather'] },
  { id: 'arrows', label: 'Arrows', tabler: ['Arrows'] },
  { id: 'shapes', label: 'Shapes', tabler: ['Shapes'] },
];

/** Emoji groups shown as chips (emojibase group numbers); flags and components are left out. */
export const EMOJI_GROUPS: readonly { id: number | null; label: string }[] = [
  { id: null, label: 'All' },
  { id: 0, label: 'Smileys' },
  { id: 1, label: 'People' },
  { id: 3, label: 'Animals' },
  { id: 4, label: 'Food' },
  { id: 5, label: 'Travel' },
  { id: 6, label: 'Activities' },
  { id: 7, label: 'Objects' },
  { id: 8, label: 'Symbols' },
];
