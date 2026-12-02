import { SegmentedControl, Stack, Text } from '@mantine/core';
import { kenkenSettingsSchema } from '../../../puzzles/kenken/definition';
import {
  KENKEN_OPERATIONS,
  KENKEN_SIZES,
  type KenkenOperations,
} from '../../../puzzles/kenken/generate';
import type { PuzzlePanelProps } from './types';

const OPERATION_LABELS: Record<KenkenOperations, string> = {
  add: '+',
  addsub: '+ −',
  all: '+ − × ÷',
};

/** KenKen's own settings: the size and which operations the cages use. */
export function KenkenPanel({ settings, onChange }: PuzzlePanelProps) {
  const current = kenkenSettingsSchema.parse(settings);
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
          data={KENKEN_SIZES.map((size) => ({
            value: String(size),
            label: `${String(size)} × ${String(size)}`,
          }))}
          onChange={(value) => {
            onChange(kenkenSettingsSchema.parse({ ...current, size: Number(value) }));
          }}
        />
      </Stack>
      <Stack gap={4}>
        <Text size="sm" fw={600}>
          Operations
        </Text>
        <SegmentedControl
          aria-label="Operations"
          fullWidth
          value={current.operations}
          data={KENKEN_OPERATIONS.map((operations) => ({
            value: operations,
            label: OPERATION_LABELS[operations],
          }))}
          onChange={(value) => {
            onChange(kenkenSettingsSchema.parse({ ...current, operations: value }));
          }}
        />
      </Stack>
    </Stack>
  );
}
