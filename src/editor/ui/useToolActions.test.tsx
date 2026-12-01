import { renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it } from 'vitest';
import { createDocumentContent, createShapeElement, createTextElement } from '../factories';
import { createEditorStore } from '../state/editorStore';
import { EditorStoreProvider } from '../state/EditorStoreProvider';
import { useToolActions } from './useToolActions';

const PAGE = { width: 384, height: 600 };

function setup() {
  const store = createEditorStore(
    'p',
    createDocumentContent({ kind: 'strip', lengthDots: 600 }, 'T'),
  );
  const { result } = renderHook(() => useToolActions(), {
    wrapper: ({ children }: { children: ReactNode }) => (
      <EditorStoreProvider store={store}>{children}</EditorStoreProvider>
    ),
  });
  return { store, actions: result.current };
}

const DRAWING = {
  source: 'tabler-filled:heart',
  label: 'Heart',
  paths: ['M1 1h2v2z'],
  viewBox: 24,
  mode: 'fill',
} as const;

describe('symbol actions', () => {
  it('adds a symbol and selects it', () => {
    const { store, actions } = setup();
    actions.addSymbol(DRAWING);
    const [element] = store.getState().content.elements;
    expect(element).toMatchObject({ type: 'symbol', name: 'Heart', mode: 'fill' });
    expect(store.getState().selection).toEqual([element?.id]);
  });

  it('appends an emoji to the selected text as one undo step', () => {
    const { store, actions } = setup();
    const text = createTextElement(PAGE, 'Hot');
    store.getState().addElement(text);
    actions.insertEmoji('🔥');
    const [element] = store.getState().content.elements;
    expect(element?.type === 'text' && element.text).toBe('Hot🔥');
    store.getState().undo();
    const [undone] = store.getState().content.elements;
    expect(undone?.type === 'text' && undone.text).toBe('Hot');
  });

  it('makes a new selected text when no text is selected', () => {
    const { store, actions } = setup();
    store.getState().addElement(createShapeElement(PAGE));
    actions.insertEmoji('🔥');
    const elements = store.getState().content.elements;
    expect(elements).toHaveLength(2);
    const added = elements[1];
    expect(added).toMatchObject({ type: 'text', text: '🔥', fontSize: 96 });
    expect(store.getState().selection).toEqual([added?.id]);
  });

  it('makes a new text when nothing is selected', () => {
    const { store, actions } = setup();
    actions.insertEmoji('🔥');
    expect(store.getState().content.elements).toHaveLength(1);
  });
});
