import { SegmentedControl } from '@mantine/core';
import { useEditor, useEditorStoreApi } from '../state/useEditor';

/** Design (editable) or Paper view (the 1-bit result). */
export function ViewToggle() {
  const store = useEditorStoreApi();
  const viewMode = useEditor((state) => state.viewMode);
  return (
    <SegmentedControl
      aria-label="View"
      size="sm"
      data={[
        { value: 'design', label: 'Design' },
        { value: 'paper', label: 'Paper view' },
      ]}
      value={viewMode}
      onChange={(value) => {
        store.getState().setViewMode(value === 'paper' ? 'paper' : 'design');
      }}
    />
  );
}
