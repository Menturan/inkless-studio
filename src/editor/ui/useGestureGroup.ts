import { useEffect, useMemo } from 'react';
import { useEditorStoreApi } from '../state/useEditor';

/**
 * Handlers that make everything done between focus and blur (typing, dragging a slider) one
 * undo step. Closing the group when the field disappears keeps history from staying paused.
 */
export function useGestureGroup(): { onFocus: () => void; onBlur: () => void } {
  const store = useEditorStoreApi();
  useEffect(
    () => () => {
      store.getState().endGesture();
    },
    [store],
  );
  return useMemo(
    () => ({
      onFocus: () => {
        store.getState().beginGesture();
      },
      onBlur: () => {
        store.getState().endGesture();
      },
    }),
    [store],
  );
}
