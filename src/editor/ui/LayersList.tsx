import { ActionIcon, Group, Stack, Text, TextInput, UnstyledButton } from '@mantine/core';
import {
  IconArrowDown,
  IconArrowUp,
  IconEye,
  IconEyeOff,
  IconLock,
  IconLockOpen,
  IconLine,
  IconPhoto,
  IconQrcode,
  IconStar,
  IconSquare,
  IconTypography,
} from '@tabler/icons-react';
import { useState, type ReactNode } from 'react';
import type { DocElement } from '../../document/schema';
import { SURFACES } from '../../theme';
import { useEditor, useEditorStoreApi } from '../state/useEditor';
import { layerLabel } from './layerLabel';

const ICONS: Record<DocElement['type'], ReactNode> = {
  text: <IconTypography size={16} />,
  image: <IconPhoto size={16} />,
  qr: <IconQrcode size={16} />,
  shape: <IconSquare size={16} />,
  line: <IconLine size={16} />,
  symbol: <IconStar size={16} />,
};

function LayerRow({
  element,
  index,
  count,
}: {
  element: DocElement;
  index: number;
  count: number;
}) {
  const store = useEditorStoreApi();
  const selected = useEditor((state) => state.selection.includes(element.id));
  const [renaming, setRenaming] = useState<string | null>(null);
  const { select, toggleHidden, toggleLocked, reorder, updateElement } = store.getState();
  // The controls take room from the name, so only the selected row shows them, on a line of
  // their own. They never appear on hover or focus: they would land under the pointer and
  // swallow the click meant for the name. Keyboard users select a row with Enter first.
  const showControls = selected && renaming === null;

  const commitRename = () => {
    if (renaming !== null && renaming.trim() !== '') {
      updateElement(element.id, { name: renaming.trim().slice(0, 60) });
    }
    setRenaming(null);
  };

  return (
    <Stack
      gap={0}
      style={{
        position: 'relative',
        borderRadius: 10,
        border: selected ? `1px solid ${SURFACES.selection}` : '1px solid transparent',
        background: selected ? '#EEF1FD' : 'transparent',
      }}
    >
      <Group gap={6} wrap="nowrap" px={10} style={{ minHeight: 44 }}>
        <Text
          c={selected ? '#1F37B0' : SURFACES.muted}
          style={{ display: 'grid', opacity: element.hidden ? 0.55 : 1 }}
        >
          {ICONS[element.type]}
        </Text>
        {renaming === null ? (
          <UnstyledButton
            aria-label={`Select ${layerLabel(element)}`}
            aria-pressed={selected}
            style={{
              flex: 1,
              minHeight: 44,
              minWidth: 0,
              textAlign: 'left',
              fontSize: 13,
              fontWeight: selected ? 600 : 400,
              color: selected ? '#1F37B0' : '#141414',
              opacity: element.hidden ? 0.55 : 1,
            }}
            onClick={() => {
              select([element.id]);
            }}
            onDoubleClick={() => {
              setRenaming(element.name);
            }}
          >
            <Text component="span" truncate="end" fz={13} fw="inherit" c="inherit" display="block">
              {layerLabel(element)}
            </Text>
          </UnstyledButton>
        ) : (
          <TextInput
            autoFocus
            aria-label="Layer name"
            size="xs"
            style={{ flex: 1 }}
            maxLength={60}
            value={renaming}
            onChange={(event) => {
              setRenaming(event.currentTarget.value);
            }}
            onBlur={commitRename}
            onKeyDown={(event) => {
              if (event.key === 'Enter') commitRename();
              if (event.key === 'Escape') setRenaming(null);
            }}
          />
        )}
        {!selected && (
          <Group gap={4} wrap="nowrap" c={SURFACES.muted}>
            {element.hidden && <IconEyeOff size={15} aria-label="Hidden" role="img" />}
            {element.locked && <IconLock size={15} aria-label="Locked" role="img" />}
          </Group>
        )}
      </Group>
      {showControls && (
        <Group gap={2} wrap="nowrap" p={2} style={{ alignSelf: 'flex-end', margin: '0 6px 6px' }}>
          <ActionIcon
            variant="subtle"
            color="ink"
            size={28}
            aria-label={element.hidden ? 'Show layer' : 'Hide layer'}
            onClick={() => {
              toggleHidden(element.id);
            }}
          >
            {element.hidden ? <IconEyeOff size={15} /> : <IconEye size={15} />}
          </ActionIcon>
          <ActionIcon
            variant="subtle"
            color="ink"
            size={28}
            aria-label={element.locked ? 'Unlock layer' : 'Lock layer'}
            onClick={() => {
              toggleLocked(element.id);
            }}
          >
            {element.locked ? <IconLock size={15} /> : <IconLockOpen size={15} />}
          </ActionIcon>
          <ActionIcon
            variant="subtle"
            color="ink"
            size={28}
            aria-label="Move layer up"
            disabled={index === 0}
            onClick={() => {
              reorder(element.id, 'forward');
            }}
          >
            <IconArrowUp size={15} />
          </ActionIcon>
          <ActionIcon
            variant="subtle"
            color="ink"
            size={28}
            aria-label="Move layer down"
            disabled={index === count - 1}
            onClick={() => {
              reorder(element.id, 'backward');
            }}
          >
            <IconArrowDown size={15} />
          </ActionIcon>
        </Group>
      )}
    </Stack>
  );
}

/** All elements, top-most first. */
export function LayersList() {
  const elements = useEditor((state) => state.content.elements);
  const top = elements.toReversed();
  if (top.length === 0) {
    return (
      <Text fz={13} c={SURFACES.muted} px={4}>
        Nothing here yet. Add text, an image or a QR code.
      </Text>
    );
  }
  return (
    <Stack gap={4} role="list" aria-label="Layers">
      {top.map((element, index) => (
        <LayerRow key={element.id} element={element} index={index} count={top.length} />
      ))}
    </Stack>
  );
}
