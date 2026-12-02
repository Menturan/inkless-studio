import { SegmentedControl, Stack, Text } from '@mantine/core';
import { slitherlinkSettingsSchema } from '../../../puzzles/slitherlink/definition';
import {
  SIZE_DIMENSIONS,
  SLITHERLINK_LEVELS,
  SLITHERLINK_SIZES,
} from '../../../puzzles/slitherlink/generate';
import type { PuzzlePanelProps } from './types';

const LEVEL_LABELS = { easy: 'Easy', hard: 'Hard' } as const;

export function SlitherlinkPanel({ settings, onChange }: PuzzlePanelProps) {
  const current = slitherlinkSettingsSchema.parse(settings);
  return (
    <Stack gap="md">
      <Stack gap={4}>
        <Text size="sm" fw={600}>
          Size
        </Text>
        <SegmentedControl
          aria-label="Size"
          fullWidth
          value={current.size}
          data={SLITHERLINK_SIZES.map((size) => ({
            value: size,
            label: `${String(SIZE_DIMENSIONS[size].cols)} × ${String(SIZE_DIMENSIONS[size].rows)}`,
          }))}
          onChange={(value) => {
            onChange(slitherlinkSettingsSchema.parse({ ...current, size: value }));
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
          data={SLITHERLINK_LEVELS.map((level) => ({ value: level, label: LEVEL_LABELS[level] }))}
          onChange={(value) => {
            onChange(slitherlinkSettingsSchema.parse({ ...current, level: value }));
          }}
        />
      </Stack>
    </Stack>
  );
}
