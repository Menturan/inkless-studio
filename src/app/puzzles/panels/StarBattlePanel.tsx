import { SegmentedControl, Stack, Text } from '@mantine/core';
import { starBattleSettingsSchema } from '../../../puzzles/star-battle/definition';
import { STAR_SIZES, starsFor } from '../../../puzzles/star-battle/generate';
import type { PuzzlePanelProps } from './types';

export function StarBattlePanel({ settings, onChange }: PuzzlePanelProps) {
  const current = starBattleSettingsSchema.parse(settings);
  const stars = starsFor(current.size);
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
          data={STAR_SIZES.map((size) => ({
            value: String(size),
            label: `${String(size)} × ${String(size)}`,
          }))}
          onChange={(value) => {
            onChange(starBattleSettingsSchema.parse({ ...current, size: Number(value) }));
          }}
        />
        <Text size="xs" c="dimmed">
          {stars === 1 ? 'One star' : `${String(stars)} stars`} in every row, column and area.
        </Text>
      </Stack>
    </Stack>
  );
}
