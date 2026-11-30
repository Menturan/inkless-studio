import { describe, expect, it } from 'vitest';
import { createDocumentContent, createShapeElement } from '../factories';
import { createEditorStore } from './editorStore';
import { applyShortcut, type ShortcutKey } from './shortcuts';

const press = (key: string, extra: Partial<ShortcutKey> = {}): ShortcutKey => ({
  key,
  ctrlKey: false,
  metaKey: false,
  shiftKey: false,
  ...extra,
});

function setup() {
  const store = createEditorStore(
    'p',
    createDocumentContent({ kind: 'strip', lengthDots: 500 }, 'T'),
  );
  const shape = createShapeElement({ width: 384, height: 500 });
  store.getState().addElement(shape);
  return { store, shape };
}

describe('applyShortcut', () => {
  it('deletes the selection with Delete and Backspace', () => {
    const { store } = setup();
    expect(applyShortcut(store, press('Delete'))).toBe(true);
    expect(store.getState().content.elements).toHaveLength(0);
    expect(applyShortcut(store, press('Backspace'))).toBe(false);
  });

  it('undoes and redoes with Ctrl or Cmd', () => {
    const { store } = setup();
    applyShortcut(store, press('z', { ctrlKey: true }));
    expect(store.getState().content.elements).toHaveLength(0);
    applyShortcut(store, press('z', { metaKey: true, shiftKey: true }));
    expect(store.getState().content.elements).toHaveLength(1);
    applyShortcut(store, press('z', { ctrlKey: true }));
    applyShortcut(store, press('y', { ctrlKey: true }));
    expect(store.getState().content.elements).toHaveLength(1);
  });

  it('duplicates with Ctrl+D', () => {
    const { store } = setup();
    expect(applyShortcut(store, press('d', { ctrlKey: true }))).toBe(true);
    expect(store.getState().content.elements).toHaveLength(2);
  });

  it('nudges by one dot, or eight with Shift, but not locked elements', () => {
    const { store, shape } = setup();
    applyShortcut(store, press('ArrowRight'));
    applyShortcut(store, press('ArrowDown', { shiftKey: true }));
    expect(store.getState().content.elements[0]).toMatchObject({ x: shape.x + 1, y: shape.y + 8 });
    store.getState().toggleLocked(shape.id);
    applyShortcut(store, press('ArrowLeft'));
    expect(store.getState().content.elements[0]?.x).toBe(shape.x + 1);
  });

  it('deselects with Escape', () => {
    const { store } = setup();
    applyShortcut(store, press('Escape'));
    expect(store.getState().selection).toEqual([]);
  });
});
