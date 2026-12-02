import { SegmentedControl, Slider, Stack, Text } from '@mantine/core';
import { MAX_LENGTH_MM, MIN_LENGTH_MM, mazeSettingsSchema } from '../../../puzzles/maze/definition';
import { MAZE_SHAPES, MAZE_SIZES } from '../../../puzzles/maze/generate';
import type { PuzzlePanelProps } from './types';

const SHAPE_LABELS = { square: 'Square', round: 'Round' } as const;
const SIZE_LABELS = { small: 'Small', medium: 'Medium', large: 'Large' } as const;
const LENGTH_STEP_MM = 10;

export function MazePanel({ settings, onChange }: PuzzlePanelProps) {
  const current = mazeSettingsSchema.parse(settings);
  return (
    <Stack gap="md">
      <Stack gap={4}>
        <Text size="sm" fw={600}>
          Shape
        </Text>
        <SegmentedControl
          aria-label="Shape"
          fullWidth
          value={current.shape}
          data={MAZE_SHAPES.map((shape) => ({ value: shape, label: SHAPE_LABELS[shape] }))}
          onChange={(value) => {
            onChange(mazeSettingsSchema.parse({ ...current, shape: value }));
          }}
        />
      </Stack>
      <Stack gap={4}>
        <Text size="sm" fw={600}>
          Size
        </Text>
        <SegmentedControl
          aria-label="Size"
          fullWidth
          value={current.size}
          data={MAZE_SIZES.map((size) => ({ value: size, label: SIZE_LABELS[size] }))}
          onChange={(value) => {
            onChange(mazeSettingsSchema.parse({ ...current, size: value }));
          }}
        />
      </Stack>
      {current.shape === 'square' && (
        <Stack gap={4}>
          <Text size="sm" fw={600}>
            Length: {current.lengthMm} mm
          </Text>
          <Slider
            aria-label="Length"
            min={MIN_LENGTH_MM}
            max={MAX_LENGTH_MM}
            step={LENGTH_STEP_MM}
            value={current.lengthMm}
            label={(value) => `${String(value)} mm`}
            onChange={(value) => {
              onChange(mazeSettingsSchema.parse({ ...current, lengthMm: value }));
            }}
          />
        </Stack>
      )}
    </Stack>
  );
}
