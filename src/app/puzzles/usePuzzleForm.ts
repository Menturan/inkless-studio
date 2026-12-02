import { useCallback, useEffect, useRef, useState } from 'react';
import { newPuzzleCode } from '../../puzzles/code';
import type { AnyPuzzle } from '../../puzzles/types';
import { savePuzzleRow, updatePuzzleRow, type PuzzleRow } from '../../storage';
import { currentTemplateLocale } from '../../templates/locale';
import { friendlyError } from '../errors/friendlyError';
import { showError } from '../notify';
import type { PuzzleChange } from './PuzzleSettings';

const TEXT_DEBOUNCE_MS = 300;

/** Keeps the page's row in state and writes every change to storage (text typing is debounced). */
export function usePuzzleForm(puzzle: AnyPuzzle, initial: PuzzleRow, stored: boolean) {
  const [row, setRow] = useState(initial);
  const pending = useRef<PuzzleChange>({});
  const timer = useRef<number | null>(null);

  const flush = useCallback(() => {
    if (timer.current !== null) window.clearTimeout(timer.current);
    timer.current = null;
    const patch = pending.current;
    pending.current = {};
    if (Object.keys(patch).length === 0) return;
    updatePuzzleRow(initial.kind, patch, initial).catch((error: unknown) => {
      showError(friendlyError(error));
    });
  }, [initial]);

  // A kind seen for the first time keeps its starting code, so the page shows the same puzzle after Print.
  useEffect(() => {
    if (stored) return;
    savePuzzleRow(initial).catch((error: unknown) => {
      showError(friendlyError(error));
    });
  }, [stored, initial]);
  // Pending text goes to storage when the page closes.
  useEffect(() => flush, [flush]);

  const change = (patch: PuzzleChange, options: { debounce: boolean } = { debounce: false }) => {
    const full = { ...patch };
    if (patch.settings !== undefined && patch.heading === undefined) {
      const device = currentTemplateLocale();
      const before = puzzle.printLocale(row.settings, device);
      const after = puzzle.printLocale(patch.settings, device);
      if (before !== after && row.heading === puzzle.printedName(before)) {
        full.heading = puzzle.printedName(after);
      }
    }
    setRow({ ...row, ...full });
    pending.current = { ...pending.current, ...full };
    if (options.debounce) {
      if (timer.current !== null) window.clearTimeout(timer.current);
      timer.current = window.setTimeout(flush, TEXT_DEBOUNCE_MS);
    } else {
      flush();
    }
  };

  return {
    row,
    change,
    newPuzzle: () => {
      change({ code: newPuzzleCode() });
    },
  };
}
