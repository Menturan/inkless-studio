import { notifications } from '@mantine/notifications';
import { useMemo } from 'react';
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

/** What the tool bar's buttons do: add an element centred on the page and select it. */
export function useToolActions(): ToolActions {
  const store = useEditorStoreApi();
  return useMemo(() => {
    const page = () => pageOf(store.getState().content);
    return {
      addText: () => {
        store.getState().addElement(createTextElement(page()));
        store.getState().requestTextFocus();
      },
      addQr: () => {
        store.getState().addElement(createQrElement(page()));
      },
      addShape: () => {
        store.getState().addElement(createShapeElement(page()));
      },
      addLine: () => {
        store.getState().addElement(createLineElement(page()));
      },
      addSymbol: (drawing) => {
        store.getState().addElement(createSymbolElement(page(), drawing));
      },
      insertEmoji: (emoji) => {
        const { selection, content, updateElement, addElement } = store.getState();
        const selected =
          selection.length === 1
            ? content.elements.find((element) => element.id === selection[0])
            : undefined;
        if (selected?.type === 'text') {
          updateElement(selected.id, { text: selected.text + emoji });
        } else {
          addElement(createEmojiElement(page(), emoji));
        }
      },
      addImage: async (file) => {
        if (file === null) return;
        try {
          const info = await putImage(file);
          const { width, height } = page();
          store.getState().addElement(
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
  }, [store]);
}
