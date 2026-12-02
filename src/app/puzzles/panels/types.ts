import type { ComponentType } from 'react';

/**
 * A puzzle kind's own settings controls. `settings` are the kind's parsed settings as `unknown`;
 * the panel parses them with its definition's schema and reports a whole new settings object.
 */
export interface PuzzlePanelProps {
  settings: unknown;
  onChange: (next: unknown) => void;
}

export interface PuzzleUi {
  Panel: ComponentType<PuzzlePanelProps>;
  /** A small static picture of the print for the chooser card (SVG, about 60 × 60). */
  Thumbnail: ComponentType;
}
