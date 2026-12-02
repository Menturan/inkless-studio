import { SegmentedControl, Select, Stack, Text } from '@mantine/core';
import { nonogramSettingsSchema } from '../../../puzzles/nonogram/definition';
import { NONOGRAM_SIZES, picturesForSize } from '../../../puzzles/nonogram/generate';
import type { PuzzlePanelProps } from './types';

/** Nonogram's own settings: the picture (or random) and the size. */
export function NonogramPanel({ settings, onChange }: PuzzlePanelProps) {
  const current = nonogramSettingsSchema.parse(settings);
  const pictures = picturesForSize(current.size)
    .map((picture) => ({ value: picture.id, label: picture.name }))
    .sort((a, b) => a.label.localeCompare(b.label));
  const available = pictures.some((picture) => picture.value === current.picture);
  return (
    <Stack gap="md">
      <Select
        label="Picture"
        allowDeselect={false}
        value={available ? current.picture : 'random'}
        data={[{ value: 'random', label: 'Random' }, ...pictures]}
        onChange={(value) => {
          if (value !== null)
            onChange(nonogramSettingsSchema.parse({ ...current, picture: value }));
        }}
      />
      <Stack gap={4}>
        <Text size="sm" fw={600}>
          Size
        </Text>
        <SegmentedControl
          aria-label="Size"
          fullWidth
          value={String(current.size)}
          data={NONOGRAM_SIZES.map((size) => ({
            value: String(size),
            label: `${String(size)} × ${String(size)}`,
          }))}
          onChange={(value) => {
            const size = Number(value);
            const exists = picturesForSize(size === 15 ? 15 : 10).some(
              (picture) => picture.id === current.picture,
            );
            onChange(
              nonogramSettingsSchema.parse({
                picture: exists ? current.picture : 'random',
                size,
              }),
            );
          }}
        />
      </Stack>
    </Stack>
  );
}
