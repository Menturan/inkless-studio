import { useContext } from 'react';
import { useStore } from 'zustand';
import type { EditorState, EditorStore } from './editorStore';
import { EditorStoreContext } from './storeContext';

/** The store itself, for imperative reads (`getState`) in event handlers. */
export function useEditorStoreApi(): EditorStore {
  const store = useContext(EditorStoreContext);
  if (store === null) throw new Error('EditorStoreProvider is missing.');
  return store;
}

export function useEditor<T>(selector: (state: EditorState) => T): T {
  return useStore(useEditorStoreApi(), selector);
}

/** Whether there is anything to undo / redo. */
export function useHistoryAvailability(): { canUndo: boolean; canRedo: boolean } {
  const store = useEditorStoreApi();
  const temporalState = useStore(store.temporal, (state) => state);
  return {
    canUndo: temporalState.pastStates.length > 0,
    canRedo: temporalState.futureStates.length > 0,
  };
}
