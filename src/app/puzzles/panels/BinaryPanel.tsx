import { SegmentedControl, Stack, Text } from '@mantine/core';
import { BINARY_LEVELS, BINARY_SIZES } from '../../../puzzles/binary/generate';
import { binarySettingsSchema } from '../../../puzzles/binary/definition';
import type { PuzzlePanelProps } from './types';

const LEVEL_LABELS = { easy: 'Easy', hard: 'Hard' } as const;

export function BinaryPanel({ settings, onChange }: PuzzlePanelProps) {
  const current = binarySettingsSchema.parse(settings);
  return (
    <Stack gap="md">
      <Stack gap={4}>
        <Text size="sm" fw={600}>
          Size
        </Text>
        <SegmentedControl
          aria-label="Size"
          fullWidth
          value={String(current.size)}
          data={BINARY_SIZES.map((size) => ({
            value: String(size),
            label: `${String(size)} × ${String(size)}`,
          }))}
          onChange={(value) => {
            onChange(binarySettingsSchema.parse({ ...current, size: Number(value) }));
          }}
        />
      </Stack>
      <Stack gap={4}>
        <Text size="sm" fw={600}>
          Level
        </Text>
        <SegmentedControl
          aria-label="Level"
          fullWidth
          value={current.level}
          data={BINARY_LEVELS.map((level) => ({ value: level, label: LEVEL_LABELS[level] }))}
          onChange={(value) => {
            onChange(binarySettingsSchema.parse({ ...current, level: value }));
          }}
        />
      </Stack>
    </Stack>
  );
}
