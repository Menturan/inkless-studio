import type { ReactNode } from 'react';
import type { EditorStore } from './editorStore';
import { EditorStoreContext } from './storeContext';

export function EditorStoreProvider({
  store,
  children,
}: {
  store: EditorStore;
  children: ReactNode;
}) {
  return <EditorStoreContext.Provider value={store}>{children}</EditorStoreContext.Provider>;
}
