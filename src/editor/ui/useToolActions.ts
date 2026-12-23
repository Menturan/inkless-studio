import { notifications } from '@mantine/notifications';
import { useMemo } from 'react';
import type { DocElement } from '../../document/schema';
import type { SymbolDrawing } from '../../features/symbols/types';
import { putImage } from '../../storage';
import {
  createImageElement,
  createLineElement,
  createEmojiElement,
  createQrElement,
  createShapeElement,
  createSymbolElement,
  createTextElement,
} from '../factories';
import { pageOf } from '../state/editorStore';
import { useEditorStoreApi } from '../state/useEditor';
import { describeImageError } from './imageErrors';

export interface ToolActions {
  addText: () => void;
  addQr: () => void;
  addShape: () => void;
  addLine: () => void;
  addImage: (file: File | null) => Promise<void>;
  addSymbol: (drawing: SymbolDrawing) => void;
  /** Appends to the selected text, or becomes a text of its own. */
  insertEmoji: (emoji: string) => void;
}

/**
 * What the tool bar's buttons do: add an element centred on the page and select it.
 * `onAdded` (must be stable) runs after each new element.
 */
export function useToolActions(onAdded?: () => void): ToolActions {
  const store = useEditorStoreApi();
  return useMemo(() => {
    const add = (element: DocElement) => {
      store.getState().addElement(element);
      onAdded?.();
    };
    const page = () => pageOf(store.getState().content);
    return {
      addText: () => {
        add(createTextElement(page()));
        store.getState().requestTextFocus();
      },
      addQr: () => {
        add(createQrElement(page()));
      },
      addShape: () => {
        add(createShapeElement(page()));
      },
      addLine: () => {
        add(createLineElement(page()));
      },
      addSymbol: (drawing) => {
        add(createSymbolElement(page(), drawing));
      },
      insertEmoji: (emoji) => {
        const { selection, content, updateElement } = store.getState();
        const selected =
          selection.length === 1
            ? content.elements.find((element) => element.id === selection[0])
            : undefined;
        if (selected?.type === 'text') {
          updateElement(selected.id, { text: selected.text + emoji });
        } else {
          add(createEmojiElement(page(), emoji));
        }
      },
      addImage: async (file) => {
        if (file === null) return;
        try {
          const info = await putImage(file);
          const { width, height } = page();
          add(
            createImageElement({
              assetId: info.id,
              naturalWidth: info.width,
              naturalHeight: info.height,
              pageWidth: width,
              pageHeight: height,
            }),
          );
        } catch (error) {
          console.error(error);
          notifications.show({
            color: 'red',
            title: 'Image not added',
            message: describeImageError(error),
          });
        }
      },
    };
  }, [store, onAdded]);
}
