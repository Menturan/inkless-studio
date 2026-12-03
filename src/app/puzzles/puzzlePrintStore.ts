import { create } from 'zustand';
import type { DocumentContent } from '../../document/schema';

export interface PendingPuzzlePrint {
  kind: string;
  part: 'puzzle' | 'answers';
  content: DocumentContent;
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
