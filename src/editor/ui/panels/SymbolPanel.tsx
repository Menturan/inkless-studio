import { Button, SegmentedControl, Slider, Stack } from '@mantine/core';
import { useMediaQuery } from '@mantine/hooks';
import { IconReplace } from '@tabler/icons-react';
import { useEffect, useRef, useState } from 'react';
import type { Ink, SymbolElement } from '../../../document/schema';
import { iconLabel } from '../../../features/symbols/catalogue';
import { SymbolPicker } from '../../../features/symbols/SymbolPicker';
import { DESKTOP_QUERY } from '../../desktopQuery';
import { useEditorStoreApi } from '../../state/useEditor';
import { SectionLabel } from './fields';

const INK_CHOICES = [
  { value: 'black', label: 'Black' },
  { value: 'white', label: 'White' },
];

const MIN_LINE_WIDTH = 0.5;
const MAX_LINE_WIDTH = 4;

function inkFrom(value: string): Ink {
  return value === 'white' ? 'white' : 'black';
}

export function SymbolPanel({ element }: { element: SymbolElement }) {
  const store = useEditorStoreApi();
  const desktop = useMediaQuery(DESKTOP_QUERY);
  const [picking, setPicking] = useState(false);
  const dragging = useRef(false);
  const currentLabel = iconLabel(element.source.split(':')[1] ?? '');
  const update = (patch: Partial<Omit<SymbolElement, 'id' | 'type'>>) => {
    store.getState().updateElement(element.id, patch);
  };
  // Dragging the slider is one undo step; never leave history paused if the panel goes away.
  useEffect(
    () => () => {
      if (dragging.current) store.getState().endGesture();
    },
    [store],
  );
  return (
    <Stack gap="sm">
      {element.mode === 'stroke' && (
        <Stack gap={4}>
          <SectionLabel>Line width</SectionLabel>
          <Slider
            aria-label="Line width"
            min={MIN_LINE_WIDTH}
            max={MAX_LINE_WIDTH}
            step={0.25}
            color="ink"
            value={element.strokeWidth}
            onChange={(strokeWidth) => {
              if (!dragging.current) {
                dragging.current = true;
                store.getState().beginGesture();
              }
              update({ strokeWidth });
            }}
            onChangeEnd={() => {
              dragging.current = false;
              store.getState().endGesture();
            }}
          />
        </Stack>
      )}
      <Stack gap={4}>
        <SectionLabel>Ink</SectionLabel>
        <SegmentedControl
          aria-label="Ink"
          data={INK_CHOICES}
          value={element.ink}
          onChange={(value) => {
            update({ ink: inkFrom(value) });
          }}
        />
      </Stack>
      <Button
        variant="default"
        leftSection={<IconReplace size={18} />}
        onClick={() => {
          setPicking(true);
        }}
      >
        Change symbol
      </Button>
      <SymbolPicker
        opened={picking}
        variant={desktop ? 'panel' : 'sheet'}
        onClose={() => {
          setPicking(false);
        }}
        onPickIcon={(drawing) => {
          update({
            source: drawing.source,
            paths: [...drawing.paths],
            viewBox: drawing.viewBox,
            mode: drawing.mode,
            // A name the user changed stays.
            ...(element.name === currentLabel ? { name: drawing.label } : {}),
          });
          setPicking(false);
        }}
      />
    </Stack>
  );
}
