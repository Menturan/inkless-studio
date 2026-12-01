import { ActionIcon, Group, SimpleGrid, Stack, Tooltip } from '@mantine/core';
import {
  IconAlignBoxCenterMiddle,
  IconArrowBarToDown,
  IconArrowBarToUp,
  IconArrowDown,
  IconArrowUp,
  IconCopy,
  IconLayoutAlignCenter,
  IconLock,
  IconLockOpen,
  IconTrash,
} from '@tabler/icons-react';
import type { ReactNode } from 'react';
import type { DocElement } from '../../../document/schema';
import { dotsToMm, mmToDots } from '../../../media/geometry';
import type { Box } from '../../state/elementOps';
import { useEditorStoreApi } from '../../state/useEditor';
import { NumberField, SectionLabel } from './fields';

function Action({
  label,
  onClick,
  children,
  active = false,
}: {
  label: string;
  onClick: () => void;
  children: ReactNode;
  active?: boolean;
}) {
  return (
    <Tooltip label={label} openDelay={400}>
      <ActionIcon
        variant={active ? 'filled' : 'default'}
        color="ink"
        size={44}
        aria-label={label}
        aria-pressed={active}
        onClick={onClick}
      >
        {children}
      </ActionIcon>
    </Tooltip>
  );
}

interface Dimension {
  label: string;
  value: number;
  commit: (mm: number) => void;
  min: number;
}

function dimensionsOf(
  element: DocElement,
  update: (patch: Record<string, number>) => void,
): Dimension[] {
  switch (element.type) {
    case 'text':
      return [
        {
          label: 'W',
          value: element.width,
          commit: (mm) => {
            update({ width: mmToDots(mm) });
          },
          min: 1,
        },
      ];
    case 'qr':
    case 'symbol':
      return [
        {
          label: 'Size',
          value: element.size,
          commit: (mm) => {
            update({ size: mmToDots(mm) });
          },
          min: 1,
        },
      ];
    case 'line':
      return [
        {
          label: 'ΔX',
          value: element.dx,
          commit: (mm) => {
            update({ dx: mmToDots(mm) });
          },
          min: -1000,
        },
        {
          label: 'ΔY',
          value: element.dy,
          commit: (mm) => {
            update({ dy: mmToDots(mm) });
          },
          min: -1000,
        },
      ];
    case 'image':
    case 'shape':
      return [
        {
          label: 'W',
          value: element.width,
          commit: (mm) => {
            update({ width: mmToDots(mm) });
          },
          min: 1,
        },
        {
          label: 'H',
          value: element.height,
          commit: (mm) => {
            update({ height: mmToDots(mm) });
          },
          min: 1,
        },
      ];
  }
}

/** Position, size, rotation and the arrange / duplicate / delete actions every element has. */
export function CommonControls({
  element,
  measureElement,
}: {
  element: DocElement;
  measureElement: (id: string) => Box | null;
}) {
  const store = useEditorStoreApi();
  const { updateElement } = store.getState();
  const update = (patch: Record<string, number>) => {
    // Values are range-checked by the store; a bad one leaves the element alone.
    updateElement(element.id, patch);
  };
  const dimensions = dimensionsOf(element, update);
  const state = () => store.getState();
  return (
    <Stack gap="sm">
      <SectionLabel>Position and size (mm)</SectionLabel>
      <SimpleGrid cols={2} spacing="xs">
        <NumberField
          label="X"
          value={dotsToMm(element.x)}
          decimalScale={1}
          step={0.5}
          onCommit={(mm) => {
            update({ x: mmToDots(mm) });
          }}
        />
        <NumberField
          label="Y"
          value={dotsToMm(element.y)}
          decimalScale={1}
          step={0.5}
          onCommit={(mm) => {
            update({ y: mmToDots(mm) });
          }}
        />
        {dimensions.map((dimension) => (
          <NumberField
            key={dimension.label}
            label={dimension.label}
            value={dotsToMm(dimension.value)}
            decimalScale={1}
            step={0.5}
            min={dotsToMm(dimension.min)}
            onCommit={dimension.commit}
          />
        ))}
        <NumberField
          label="Rotation (°)"
          value={element.rotation}
          decimalScale={0}
          min={-360}
          max={360}
          onCommit={(degrees) => {
            update({ rotation: degrees });
          }}
        />
      </SimpleGrid>
      <Group gap={6}>
        <Action
          label="Duplicate"
          onClick={() => {
            state().duplicateSelected();
          }}
        >
          <IconCopy size={18} />
        </Action>
        <Action
          label={element.locked ? 'Unlock' : 'Lock'}
          active={element.locked}
          onClick={() => {
            state().toggleLocked(element.id);
          }}
        >
          {element.locked ? <IconLock size={18} /> : <IconLockOpen size={18} />}
        </Action>
        <Action
          label="Delete"
          onClick={() => {
            state().removeElements([element.id]);
          }}
        >
          <IconTrash size={18} />
        </Action>
      </Group>
      <Group gap={6}>
        <Action
          label="Bring to front"
          onClick={() => {
            state().reorder(element.id, 'front');
          }}
        >
          <IconArrowBarToUp size={18} />
        </Action>
        <Action
          label="Bring forward"
          onClick={() => {
            state().reorder(element.id, 'forward');
          }}
        >
          <IconArrowUp size={18} />
        </Action>
        <Action
          label="Send backward"
          onClick={() => {
            state().reorder(element.id, 'backward');
          }}
        >
          <IconArrowDown size={18} />
        </Action>
        <Action
          label="Send to back"
          onClick={() => {
            state().reorder(element.id, 'back');
          }}
        >
          <IconArrowBarToDown size={18} />
        </Action>
        <Action
          label="Centre horizontally"
          onClick={() => {
            state().alignSelected('horizontal', measureElement);
          }}
        >
          <IconLayoutAlignCenter size={18} />
        </Action>
        <Action
          label="Centre vertically"
          onClick={() => {
            state().alignSelected('vertical', measureElement);
          }}
        >
          <IconAlignBoxCenterMiddle size={18} />
        </Action>
      </Group>
    </Stack>
  );
}
