import type { DocElement } from '../../document/schema';
import { useEditor } from '../state/useEditor';

/** The selected element when exactly one is selected. */
export function useSelectedElement(): DocElement | undefined {
  return useEditor((state) =>
    state.selection.length === 1
      ? state.content.elements.find((element) => element.id === state.selection[0])
      : undefined,
  );
}
