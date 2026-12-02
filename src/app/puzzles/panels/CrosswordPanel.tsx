import { SegmentedControl, Stack } from '@mantine/core';
import { crosswordSettingsSchema } from '../../../puzzles/crossword/definition';
import { CROSSWORD_SIZES } from '../../../puzzles/crossword/generate';
import { parseOwnClued } from '../../../puzzles/words/own';
import { Field, WordSourceControls } from './WordSourceControls';
import { wordCountLine } from './wordCountLine';
import type { PuzzlePanelProps } from './types';

const SIZE_LABELS = { small: 'Small', medium: 'Medium', large: 'Large' } as const;

/** Crossword settings: word source, language, topic or own words with clues, and the size. */
export function CrosswordPanel({ settings, onChange }: PuzzlePanelProps) {
  const parsed = crosswordSettingsSchema.parse(settings);
  const own = parseOwnClued(parsed.ownWords, parsed.language);
  return (
    <Stack gap="md">
      <WordSourceControls
        settings={parsed}
        onChange={onChange}
        ownLabel="Your words and clues, one per line"
        ownHelper={`${wordCountLine(own.entries.length, own.rejected.length)}. Write WORD: clue on each line.`}
        ownPlaceholder="sun: It shines in the day"
      />
      <Field label="Size">
        <SegmentedControl
          aria-label="Size"
          fullWidth
          value={parsed.size}
          data={CROSSWORD_SIZES.map((size) => ({ value: size, label: SIZE_LABELS[size] }))}
          onChange={(value) => {
            const size = CROSSWORD_SIZES.find((candidate) => candidate === value);
            if (size !== undefined) onChange({ ...parsed, size });
          }}
        />
      </Field>
    </Stack>
  );
}
