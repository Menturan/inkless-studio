import { SegmentedControl, Select, Stack, Switch } from '@mantine/core';
import type { Ink, ShapeElement } from '../../../document/schema';
import { useEditorStoreApi } from '../../state/useEditor';
import { NumberField, SectionLabel } from './fields';

const SHAPES: { value: ShapeElement['shape']; label: string }[] = [
  { value: 'rect', label: 'Rectangle' },
  { value: 'ellipse', label: 'Ellipse' },
  { value: 'triangle', label: 'Triangle' },
  { value: 'star', label: 'Star' },
  { value: 'heart', label: 'Heart' },
];

const INK_CHOICES = [
  { value: 'none', label: 'None' },
  { value: 'black', label: 'Black' },
  { value: 'white', label: 'White' },
];

function inkFrom(value: string): Ink | null {
  return value === 'black' ? 'black' : value === 'white' ? 'white' : null;
}

export function ShapePanel({ element }: { element: ShapeElement }) {
  const store = useEditorStoreApi();
  const update = (patch: Partial<Omit<ShapeElement, 'id' | 'type'>>) => {
    store.getState().updateElement(element.id, patch);
  };
  return (
    <Stack gap="sm">
      <Select
        label="Shape"
        allowDeselect={false}
        data={SHAPES}
        value={element.shape}
        onChange={(value) => {
          const shape = SHAPES.find((candidate) => candidate.value === value);
          if (shape) update({ shape: shape.value });
        }}
      />
      <Stack gap={4}>
        <SectionLabel>Fill</SectionLabel>
        <SegmentedControl
          aria-label="Fill"
          data={INK_CHOICES}
          value={element.fill ?? 'none'}
          onChange={(value) => {
            update({ fill: inkFrom(value) });
          }}
        />
      </Stack>
      <Stack gap={4}>
        <SectionLabel>Stroke</SectionLabel>
        <SegmentedControl
          aria-label="Stroke"
          data={INK_CHOICES}
          value={element.stroke ?? 'none'}
          onChange={(value) => {
            update({ stroke: inkFrom(value) });
          }}
        />
      </Stack>
      <NumberField
        label="Stroke width (dots)"
        min={0}
        max={500}
        value={element.strokeWidth}
        onCommit={(strokeWidth) => {
          update({ strokeWidth });
        }}
      />
      {element.shape === 'rect' && (
        <NumberField
          label="Corner radius (dots)"
          min={0}
          max={5000}
          value={element.cornerRadius}
          onCommit={(cornerRadius) => {
            update({ cornerRadius });
          }}
        />
      )}
      <Switch
        label="Dashed stroke"
        checked={element.dashed}
        onChange={(event) => {
          update({ dashed: event.currentTarget.checked });
        }}
      />
    </Stack>
  );
}
