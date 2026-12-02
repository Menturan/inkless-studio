import { SegmentedControl, Stack, Text } from '@mantine/core';
import { skyscrapersSettingsSchema } from '../../../puzzles/skyscrapers/definition';
import { SKYSCRAPER_LEVELS, SKYSCRAPER_SIZES } from '../../../puzzles/skyscrapers/generate';
import type { PuzzlePanelProps } from './types';

const LEVEL_LABELS = { easy: 'Easy', hard: 'Hard' } as const;

/** Skyscrapers' own settings: the size and the level. */
export function SkyscrapersPanel({ settings, onChange }: PuzzlePanelProps) {
  const current = skyscrapersSettingsSchema.parse(settings);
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
          data={SKYSCRAPER_SIZES.map((size) => ({
            value: String(size),
            label: `${String(size)} × ${String(size)}`,
          }))}
          onChange={(value) => {
            onChange(skyscrapersSettingsSchema.parse({ ...current, size: Number(value) }));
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
          data={SKYSCRAPER_LEVELS.map((level) => ({ value: level, label: LEVEL_LABELS[level] }))}
          onChange={(value) => {
            onChange(skyscrapersSettingsSchema.parse({ ...current, level: value }));
          }}
        />
      </Stack>
    </Stack>
  );
}
