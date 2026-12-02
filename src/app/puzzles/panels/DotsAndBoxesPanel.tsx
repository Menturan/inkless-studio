import { SegmentedControl, Stack, Text } from '@mantine/core';
import { dotsAndBoxesSettingsSchema } from '../../../puzzles/dots-and-boxes/definition';
import { DOTS_PER_SIDE, DOTS_SIZES } from '../../../puzzles/dots-and-boxes/layout';
import type { PuzzlePanelProps } from './types';

const SIZE_LABELS = { small: 'Small', medium: 'Medium', large: 'Large' } as const;

export function DotsAndBoxesPanel({ settings, onChange }: PuzzlePanelProps) {
  const current = dotsAndBoxesSettingsSchema.parse(settings);
  const count = DOTS_PER_SIDE[current.size];
  return (
    <Stack gap={4}>
      <Text size="sm" fw={600}>
        Size
      </Text>
      <SegmentedControl
        aria-label="Size"
        fullWidth
        value={current.size}
        data={DOTS_SIZES.map((size) => ({ value: size, label: SIZE_LABELS[size] }))}
        onChange={(value) => {
          onChange(dotsAndBoxesSettingsSchema.parse({ ...current, size: value }));
        }}
      />
      <Text size="xs" c="dimmed">
        {count} × {count} dots, {(count - 1) * (count - 1)} boxes.
      </Text>
    </Stack>
  );
}
