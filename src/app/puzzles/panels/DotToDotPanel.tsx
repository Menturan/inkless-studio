import { SegmentedControl, Select, Stack, Text } from '@mantine/core';
import { dotToDotSettingsSchema } from '../../../puzzles/dot-to-dot/definition';
import { DOT_AMOUNTS, DOT_COUNTS } from '../../../puzzles/dot-to-dot/dots';
import { DOT_PICTURES } from '../../../puzzles/dot-to-dot/pictures';
import type { PuzzlePanelProps } from './types';

const AMOUNT_LABELS = { few: 'Few', some: 'Some', many: 'Many' } as const;

export function DotToDotPanel({ settings, onChange }: PuzzlePanelProps) {
  const current = dotToDotSettingsSchema.parse(settings);
  const known = DOT_PICTURES.some((picture) => picture.id === current.picture);
  return (
    <Stack gap="md">
      <Select
        label="Picture"
        allowDeselect={false}
        value={known ? current.picture : 'random'}
        data={[
          { value: 'random', label: 'Random' },
          ...DOT_PICTURES.map((picture) => ({ value: picture.id, label: picture.name })),
        ]}
        onChange={(value) => {
          if (value !== null)
            onChange(dotToDotSettingsSchema.parse({ ...current, picture: value }));
        }}
        styles={{ label: { fontWeight: 600, fontSize: 'var(--mantine-font-size-xs)' } }}
      />
      <Stack gap={4}>
        <Text size="sm" fw={600}>
          Number of dots
        </Text>
        <SegmentedControl
          aria-label="Number of dots"
          fullWidth
          value={current.dots}
          data={DOT_AMOUNTS.map((amount) => ({
            value: amount,
            label: `${AMOUNT_LABELS[amount]} (${String(DOT_COUNTS[amount])})`,
          }))}
          onChange={(value) => {
            onChange(dotToDotSettingsSchema.parse({ ...current, dots: value }));
          }}
        />
        <Text size="xs" c="dimmed">
          A picture with a short outline gets a few dots fewer so the numbers stay readable.
        </Text>
      </Stack>
    </Stack>
  );
}
