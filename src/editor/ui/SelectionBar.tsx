import { Button, Group } from '@mantine/core';
import { SURFACES } from '../../theme';
import { useEditorStoreApi } from '../state/useEditor';

/** What can be done with the selected element on a phone while its properties are closed. */
export function SelectionBar({ bottom, onEdit }: { bottom: number; onEdit: () => void }) {
  const store = useEditorStoreApi();
  return (
    <Group
      role="group"
      aria-label="Selected element"
      gap={4}
      p={4}
      wrap="nowrap"
      style={{
        position: 'absolute',
        right: 12,
        bottom,
        background: SURFACES.card,
        border: `1px solid ${SURFACES.line}`,
        borderRadius: 12,
      }}
    >
      <Button color="ink" h={44} px={18} onClick={onEdit}>
        Edit
      </Button>
      <Button
        variant="subtle"
        color="ink"
        h={44}
        px={14}
        onClick={() => {
          store.getState().duplicateSelected();
        }}
      >
        Copy
      </Button>
      <Button
        variant="subtle"
        color="ink"
        h={44}
        px={14}
        onClick={() => {
          store.getState().removeSelected();
        }}
      >
        Delete
      </Button>
    </Group>
  );
}
