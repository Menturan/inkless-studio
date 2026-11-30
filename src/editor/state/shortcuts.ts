import type { EditorStore } from './editorStore';

export interface ShortcutKey {
  key: string;
  ctrlKey: boolean;
  metaKey: boolean;
  shiftKey: boolean;
}

const NUDGE_DOTS = 1;
/** Shift + arrow: one millimetre. */
const NUDGE_SHIFT_DOTS = 8;

const ARROWS: Record<string, { x: number; y: number }> = {
  ArrowLeft: { x: -1, y: 0 },
  ArrowRight: { x: 1, y: 0 },
  ArrowUp: { x: 0, y: -1 },
  ArrowDown: { x: 0, y: 1 },
};

/**
 * Runs the editor shortcut for a key press, if there is one. Returns whether it was handled
 * (so the caller can stop the browser's own action). The caller leaves keys alone while the
 * user types in a field.
 */
export function applyShortcut(store: EditorStore, press: ShortcutKey): boolean {
  const state = store.getState();
  const modifier = press.ctrlKey || press.metaKey;
  const key = press.key.length === 1 ? press.key.toLowerCase() : press.key;

  if (modifier) {
    if (key === 'z') {
      if (press.shiftKey) state.redo();
      else state.undo();
      return true;
    }
    if (key === 'y') {
      state.redo();
      return true;
    }
    if (key === 'd') {
      state.duplicateSelected();
      return true;
    }
    return false;
  }

  if (key === 'Delete' || key === 'Backspace') {
    if (state.selection.length === 0) return false;
    state.removeSelected();
    return true;
  }
  if (key === 'Escape') {
    state.select([]);
    return true;
  }
  const arrow = ARROWS[key];
  if (arrow !== undefined && state.selection.length > 0) {
    const step = press.shiftKey ? NUDGE_SHIFT_DOTS : NUDGE_DOTS;
    for (const element of state.content.elements) {
      if (!state.selection.includes(element.id) || element.locked) continue;
      state.updateElement(element.id, {
        x: element.x + arrow.x * step,
        y: element.y + arrow.y * step,
      });
    }
    return true;
  }
  return false;
}
