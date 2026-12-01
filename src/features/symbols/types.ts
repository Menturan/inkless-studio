export type IconStyle = 'outline' | 'filled';

/** A picked icon, ready to become (or replace the drawing of) a symbol element. */
export interface SymbolDrawing {
  /** e.g. "tabler:box" or "tabler-filled:heart". */
  source: string;
  /** Shown as the layer name, e.g. "Box". */
  label: string;
  paths: readonly string[];
  viewBox: number;
  mode: 'stroke' | 'fill';
}

export interface IconEntry {
  /** Tabler's kebab-case name, e.g. "building-store". */
  name: string;
  /** Readable name, e.g. "Building store". */
  label: string;
  /** Tabler's category, e.g. "Food". */
  category: string;
  /** Lower-case search text: the name with spaces plus every tag. */
  search: string;
  hasFilled: boolean;
}

export interface EmojiEntry {
  /** The emoji itself. */
  unicode: string;
  label: string;
  group: number;
  /** Lower-case search text: the label plus every tag. */
  search: string;
}
