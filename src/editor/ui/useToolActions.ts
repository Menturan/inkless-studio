import { notifications } from '@mantine/notifications';
import { useMemo } from 'react';
import { putImage } from '../../storage';
import {
  createImageElement,
  createLineElement,
  createQrElement,
  createShapeElement,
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
