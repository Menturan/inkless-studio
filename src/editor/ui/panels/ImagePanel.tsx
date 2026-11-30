import { Button, FileButton, Select, Stack } from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { IconPhotoEdit, IconReplace } from '@tabler/icons-react';
import { useState } from 'react';
import type { ImageElement } from '../../../document/schema';
import { DITHER_LABELS } from '../../../features/image-edit/ditherLabels';
import { ImageEditorModal } from '../../../features/image-edit/ImageEditorModal';
import { DITHER_ALGORITHMS } from '../../../raster/types';
import { putImage } from '../../../storage';
import { useEditorStoreApi } from '../../state/useEditor';
import { describeImageError } from '../imageErrors';

const DITHER_OPTIONS = DITHER_ALGORITHMS.map((algorithm) => ({
  value: algorithm,
  label: DITHER_LABELS[algorithm],
}));

export function ImagePanel({ element }: { element: ImageElement }) {
  const store = useEditorStoreApi();
  const [editing, setEditing] = useState(false);

  const replace = async (file: File | null) => {
    if (file === null) return;
    try {
      const info = await putImage(file);
      store.getState().replaceElement({
        ...element,
        assetId: info.id,
        crop: null,
        height: Math.max(1, Math.round((element.width * info.height) / info.width)),
      });
    } catch (error) {
      console.error(error);
      notifications.show({
        color: 'red',
        title: 'Image not replaced',
        message: describeImageError(error),
      });
    }
  };

  return (
    <Stack gap="sm">
      <Button
        leftSection={<IconPhotoEdit size={18} />}
        size="md"
        onClick={() => {
          setEditing(true);
        }}
      >
        Edit image
      </Button>
      <Select
        label="Dithering"
        allowDeselect={false}
        data={DITHER_OPTIONS}
        value={element.dither}
        onChange={(value) => {
          const dither = DITHER_ALGORITHMS.find((algorithm) => algorithm === value);
          if (dither) store.getState().updateElement(element.id, { dither });
        }}
      />
      <FileButton
        accept="image/*"
        onChange={(file) => {
          void replace(file);
        }}
      >
        {(props) => (
          <Button {...props} variant="default" size="md" leftSection={<IconReplace size={18} />}>
            Replace image
          </Button>
        )}
      </FileButton>
      <ImageEditorModal
        element={editing ? element : null}
        onCancel={() => {
          setEditing(false);
        }}
        onDone={(edited) => {
          store.getState().replaceElement(edited);
          setEditing(false);
        }}
      />
    </Stack>
  );
}
