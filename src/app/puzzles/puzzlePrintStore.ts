import { create } from 'zustand';
import type { DocumentContent } from '../../document/schema';
import type { PuzzleSnapshot } from '../../storage';

export interface PendingPuzzlePrint {
  kind: string;
  part: 'puzzle' | 'answers';
  content: DocumentContent;
  /** What was composed, recorded in the history once the print succeeds. */
  snapshot: PuzzleSnapshot;
  /** The build's short settings description, kept with the history row. */
  label: string;
  /** Where the print screen's back link goes instead of the puzzle page. */
  backTo?: string;
}

interface PuzzlePrintStore {
  /** The composed puzzle waiting on the print screen; in memory only, so a reload clears it. */
  pending: PendingPuzzlePrint | null;
  setPending: (pending: PendingPuzzlePrint | null) => void;
}

export const usePuzzlePrintStore = create<PuzzlePrintStore>((set) => ({
  pending: null,
  setPending: (pending) => {
    set({ pending });
  },
}));
