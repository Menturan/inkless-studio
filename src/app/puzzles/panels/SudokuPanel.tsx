import { SegmentedControl, Stack, Text } from '@mantine/core';
import { sudokuSettingsSchema } from '../../../puzzles/sudoku/definition';
import { SUDOKU_LEVELS, type SudokuLevel } from '../../../puzzles/sudoku/generate';
import type { PuzzlePanelProps } from './types';

const LEVEL_LABELS: Record<SudokuLevel, string> = {
  easy: 'Easy',
  medium: 'Medium',
  hard: 'Hard',
  expert: 'Expert',
};

/** Sudoku's own settings: the level. */
export function SudokuPanel({ settings, onChange }: PuzzlePanelProps) {
  const parsed = sudokuSettingsSchema.parse(settings);
  return (
    <Stack gap={6}>
      <Text fw={600} size="xs" component="span">
        Level
      </Text>
      <SegmentedControl
        aria-label="Level"
        fullWidth
        value={parsed.level}
        data={SUDOKU_LEVELS.map((level) => ({ value: level, label: LEVEL_LABELS[level] }))}
        onChange={(value) => {
          const level = SUDOKU_LEVELS.find((candidate) => candidate === value);
          if (level !== undefined) onChange({ ...parsed, level });
        }}
      />
    </Stack>
  );
}
