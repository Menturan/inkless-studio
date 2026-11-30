import { describe, expect, it } from 'vitest';
import type { DocElement } from '../../document/schema';
import { createDocumentContent, createShapeElement, createTextElement } from '../factories';
import { createEditorStore } from './editorStore';

function setup() {
  const content = createDocumentContent({ kind: 'strip', lengthDots: 520 }, 'Test');
  return createEditorStore('p1', content);
}

function ids(store: ReturnType<typeof setup>): string[] {
  return store.getState().content.elements.map((element) => element.id);
}

describe('editor store', () => {
  it('adds an element and selects it', () => {
    const store = setup();
    const text = createTextElement({ width: 384, height: 520 });
    store.getState().addElement(text);
    expect(ids(store)).toEqual([text.id]);
    expect(store.getState().selection).toEqual([text.id]);
  });

  it('updates an element with a valid patch and ignores an invalid one', () => {
    const store = setup();
    const text = createTextElement({ width: 384, height: 520 });
    store.getState().addElement(text);
    store.getState().updateElement(text.id, { fontSize: 60 });
    store.getState().updateElement(text.id, { fontSize: -5 });
    const updated = store.getState().content.elements[0];
    expect(updated?.type === 'text' && updated.fontSize).toBe(60);
  });

  it('removes, duplicates with an offset, and reorders', () => {
    const store = setup();
    const a = createShapeElement({ width: 384, height: 520 });
    const b = createTextElement({ width: 384, height: 520 });
    const c = createShapeElement({ width: 384, height: 520 });
    for (const element of [a, b, c]) store.getState().addElement(element);

    store.getState().reorder(a.id, 'front');
    expect(ids(store)).toEqual([b.id, c.id, a.id]);
    store.getState().reorder(a.id, 'backward');
    expect(ids(store)).toEqual([b.id, a.id, c.id]);
    store.getState().reorder(c.id, 'back');
    expect(ids(store)).toEqual([c.id, b.id, a.id]);
    store.getState().reorder(c.id, 'forward');
    expect(ids(store)).toEqual([b.id, c.id, a.id]);

    store.getState().select([a.id]);
    store.getState().duplicateSelected();
    const copy = store.getState().content.elements.at(-1);
    expect(copy?.id).not.toBe(a.id);
    expect(copy?.x).toBe(a.x + 16);
    expect(copy?.y).toBe(a.y + 16);
    expect(store.getState().selection).toEqual([copy?.id]);

    store.getState().removeElements([b.id]);
    expect(ids(store)).not.toContain(b.id);
  });

  it('undoes and redoes, and prunes the selection to elements that exist', () => {
    const store = setup();
    const shape = createShapeElement({ width: 384, height: 520 });
    store.getState().addElement(shape);
    expect(store.getState().selection).toEqual([shape.id]);
    store.getState().undo();
    expect(ids(store)).toEqual([]);
    expect(store.getState().selection).toEqual([]);
    store.getState().redo();
    expect(ids(store)).toEqual([shape.id]);
  });

  it('makes a whole gesture one undo step', () => {
    const store = setup();
    const shape = createShapeElement({ width: 384, height: 520 });
    store.getState().addElement(shape);
    store.getState().beginGesture();
    for (let x = 1; x <= 20; x += 1) store.getState().updateElement(shape.id, { x });
    store.getState().endGesture();
    const moved = store.getState().content.elements[0];
    expect(moved?.x).toBe(20);
    store.getState().undo();
    expect(store.getState().content.elements[0]?.x).toBe(shape.x);
    store.getState().undo();
    expect(ids(store)).toEqual([]);
  });

  it('records a gesture that changed nothing as no step', () => {
    const store = setup();
    store.getState().beginGesture();
    store.getState().endGesture();
    expect(store.temporal.getState().pastStates).toHaveLength(0);
  });

  it('sets the format, print settings and name, toggles hidden and locked', () => {
    const store = setup();
    const shape = createShapeElement({ width: 384, height: 520 });
    store.getState().addElement(shape);
    store.getState().setFormat({ kind: 'strip', lengthDots: 800 });
    store.getState().setPrintSettings({ copies: 3 });
    store.getState().rename('Renamed');
    store.getState().toggleHidden(shape.id);
    store.getState().toggleLocked(shape.id);
    const { content } = store.getState();
    expect(content.format).toEqual({ kind: 'strip', lengthDots: 800 });
    expect(content.printSettings.copies).toBe(3);
    expect(content.name).toBe('Renamed');
    const element: DocElement | undefined = content.elements[0];
    expect(element?.hidden).toBe(true);
    expect(element?.locked).toBe(true);
  });

  it('aligns the selection to the page centre', () => {
    const store = setup();
    const shape = { ...createShapeElement({ width: 384, height: 520 }), x: 0, y: 0 };
    store.getState().addElement(shape);
    store.getState().alignSelected('horizontal');
    store.getState().alignSelected('vertical');
    const aligned = store.getState().content.elements[0];
    expect(aligned?.x).toBe(192 - shape.width / 2);
    expect(aligned?.y).toBe(260 - shape.height / 2);
  });

  it('limits history to 100 steps', () => {
    const store = setup();
    const shape = createShapeElement({ width: 384, height: 520 });
    store.getState().addElement(shape);
    for (let x = 1; x <= 150; x += 1) store.getState().updateElement(shape.id, { x });
    expect(store.temporal.getState().pastStates.length).toBe(100);
  });
});
