import { SegmentedControl, Stack, Text } from '@mantine/core';
import { futoshikiSettingsSchema } from '../../../puzzles/futoshiki/definition';
import { FUTOSHIKI_LEVELS, FUTOSHIKI_SIZES } from '../../../puzzles/futoshiki/generate';
import type { PuzzlePanelProps } from './types';

const LEVEL_LABELS = { easy: 'Easy', medium: 'Medium', hard: 'Hard' } as const;

/** Futoshiki's own settings: the size and the level. */
export function FutoshikiPanel({ settings, onChange }: PuzzlePanelProps) {
  const current = futoshikiSettingsSchema.parse(settings);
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
          data={FUTOSHIKI_SIZES.map((size) => ({
            value: String(size),
            label: `${String(size)} × ${String(size)}`,
          }))}
          onChange={(value) => {
            onChange(futoshikiSettingsSchema.parse({ ...current, size: Number(value) }));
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
          data={FUTOSHIKI_LEVELS.map((level) => ({ value: level, label: LEVEL_LABELS[level] }))}
          onChange={(value) => {
            onChange(futoshikiSettingsSchema.parse({ ...current, level: value }));
          }}
        />
      </Stack>
    </Stack>
  );
}
