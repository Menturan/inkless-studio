import { SegmentedControl, Stack, Switch } from '@mantine/core';
import type { LineElement } from '../../../document/schema';
import { useEditorStoreApi } from '../../state/useEditor';
import { NumberField, SectionLabel } from './fields';

export function LinePanel({ element }: { element: LineElement }) {
  const store = useEditorStoreApi();
  const update = (patch: Partial<Omit<LineElement, 'id' | 'type'>>) => {
    store.getState().updateElement(element.id, patch);
  };
  return (
    <Stack gap="sm">
      <NumberField
        label="Stroke width (dots)"
        min={1}
        max={500}
        value={element.strokeWidth}
        onCommit={(strokeWidth) => {
          update({ strokeWidth });
        }}
      />
      <Stack gap={4}>
        <SectionLabel>Ink</SectionLabel>
        <SegmentedControl
          aria-label="Ink"
          data={[
            { value: 'black', label: 'Black' },
            { value: 'white', label: 'White' },
          ]}
          value={element.stroke}
          onChange={(value) => {
            update({ stroke: value === 'white' ? 'white' : 'black' });
          }}
        />
      </Stack>
      <Switch
        label="Dashed"
        checked={element.dashed}
        onChange={(event) => {
          update({ dashed: event.currentTarget.checked });
        }}
      />
      <Switch
        label="Arrow at the start"
        checked={element.startArrow}
        onChange={(event) => {
          update({ startArrow: event.currentTarget.checked });
        }}
      />
      <Switch
        label="Arrow at the end"
        checked={element.endArrow}
        onChange={(event) => {
          update({ endArrow: event.currentTarget.checked });
        }}
      />
    </Stack>
  );
}
