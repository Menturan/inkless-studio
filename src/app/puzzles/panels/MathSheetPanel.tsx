import { Checkbox, SegmentedControl, Stack, Text } from '@mantine/core';
import { mathSheetSettingsSchema } from '../../../puzzles/math-sheet/definition';
import {
  COUNTS,
  OPERATIONS,
  OPERATION_SYMBOLS,
  RANGES,
} from '../../../puzzles/math-sheet/generate';
import type { PuzzlePanelProps } from './types';

const OPERATION_NAMES = {
  add: 'Plus',
  sub: 'Minus',
  mul: 'Times',
  div: 'Divide',
} as const;
const RANGE_LABELS = {
  to10: 'To 10',
  to20: 'To 20',
  to100: 'To 100',
  tables: 'Tables',
} as const;

export function MathSheetPanel({ settings, onChange }: PuzzlePanelProps) {
  const current = mathSheetSettingsSchema.parse(settings);
  return (
    <Stack gap="md">
      <Stack gap={6}>
        <Text size="sm" fw={600}>
          Operations
        </Text>
        {OPERATIONS.map((operation) => {
          const checked = current.operations.includes(operation);
          return (
            <Checkbox
              key={operation}
              label={`${OPERATION_NAMES[operation]} (${OPERATION_SYMBOLS[operation]})`}
              checked={checked}
              // At least one operation stays on.
              disabled={checked && current.operations.length === 1}
              onChange={(event) => {
                const next = event.currentTarget.checked
                  ? [...current.operations, operation]
                  : current.operations.filter((candidate) => candidate !== operation);
                onChange(mathSheetSettingsSchema.parse({ ...current, operations: next }));
              }}
            />
          );
        })}
      </Stack>
      <Stack gap={4}>
        <Text size="sm" fw={600}>
          Number range
        </Text>
        <SegmentedControl
          aria-label="Number range"
          fullWidth
          value={current.range}
          data={RANGES.map((range) => ({ value: range, label: RANGE_LABELS[range] }))}
          onChange={(value) => {
            onChange(mathSheetSettingsSchema.parse({ ...current, range: value }));
          }}
        />
        <Text size="xs" c="dimmed">
          Tables means the times tables 1 to 10 for multiplying and dividing.
        </Text>
      </Stack>
      <Stack gap={4}>
        <Text size="sm" fw={600}>
          Number of sums
        </Text>
        <SegmentedControl
          aria-label="Number of sums"
          fullWidth
          value={String(current.count)}
          data={COUNTS.map((count) => ({ value: String(count), label: String(count) }))}
          onChange={(value) => {
            onChange(mathSheetSettingsSchema.parse({ ...current, count: Number(value) }));
          }}
        />
      </Stack>
    </Stack>
  );
}
