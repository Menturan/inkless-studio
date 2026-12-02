import { SegmentedControl, Slider, Stack, Text } from '@mantine/core';
import {
  MAX_BOARDS,
  MAX_LENGTH_MM,
  MIN_BOARDS,
  MIN_LENGTH_MM,
  ticTacToeSettingsSchema,
} from '../../../puzzles/tic-tac-toe/definition';
import type { PuzzlePanelProps } from './types';

const LENGTH_STEP_MM = 10;

export function TicTacToePanel({ settings, onChange }: PuzzlePanelProps) {
  const current = ticTacToeSettingsSchema.parse(settings);
  return (
    <Stack gap="md">
      <Stack gap={4}>
        <Text size="sm" fw={600}>
          Mode
        </Text>
        <SegmentedControl
          aria-label="Mode"
          fullWidth
          value={current.mode}
          data={[
            { value: 'three', label: '3 in a row' },
            { value: 'five', label: '5 in a row' },
          ]}
          onChange={(value) => {
            onChange(ticTacToeSettingsSchema.parse({ ...current, mode: value }));
          }}
        />
      </Stack>
      {current.mode === 'three' ? (
        <Stack gap={4}>
          <Text size="sm" fw={600}>
            Boards: {current.boards}
          </Text>
          <Slider
            aria-label="Boards"
            min={MIN_BOARDS}
            max={MAX_BOARDS}
            step={1}
            value={current.boards}
            onChange={(value) => {
              onChange(ticTacToeSettingsSchema.parse({ ...current, boards: value }));
            }}
          />
        </Stack>
      ) : (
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
              onChange(ticTacToeSettingsSchema.parse({ ...current, lengthMm: value }));
            }}
          />
        </Stack>
      )}
    </Stack>
  );
}
