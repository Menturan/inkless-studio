import { SegmentedControl, Stack, Text } from '@mantine/core';
import { battleshipSettingsSchema } from '../../../puzzles/battleship/definition';
import { BATTLESHIP_SIZES, fleetSummary } from '../../../puzzles/battleship/layout';
import type { PuzzlePanelProps } from './types';

export function BattleshipPanel({ settings, onChange }: PuzzlePanelProps) {
  const current = battleshipSettingsSchema.parse(settings);
  return (
    <Stack gap={4}>
      <Text size="sm" fw={600}>
        Size
      </Text>
      <SegmentedControl
        aria-label="Size"
        fullWidth
        value={String(current.size)}
        data={BATTLESHIP_SIZES.map((size) => ({
          value: String(size),
          label: `${String(size)} × ${String(size)}`,
        }))}
        onChange={(value) => {
          onChange(battleshipSettingsSchema.parse({ ...current, size: Number(value) }));
        }}
      />
      <Text size="xs" c="dimmed">
        Fleet: {fleetSummary(current.size)} (ships × squares).
      </Text>
    </Stack>
  );
}
