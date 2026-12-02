import { Checkbox, SegmentedControl, Stack } from '@mantine/core';
import { wordScrambleSettingsSchema } from '../../../puzzles/word-scramble/definition';
import { SCRAMBLE_COUNTS } from '../../../puzzles/word-scramble/generate';
import { parseOwnWords } from '../../../puzzles/words/own';
import { Field, WordSourceControls } from './WordSourceControls';
import { wordCountLine } from './wordCountLine';
import type { PuzzlePanelProps } from './types';

/** Word scramble settings: word source, language, topic or own words, how many, and hints. */
export function WordScramblePanel({ settings, onChange }: PuzzlePanelProps) {
  const parsed = wordScrambleSettingsSchema.parse(settings);
  const own = parseOwnWords(parsed.ownWords, parsed.language);
  return (
    <Stack gap="md">
      <WordSourceControls
        settings={parsed}
        onChange={onChange}
        ownLabel="Your words, one per line or with commas"
        ownHelper={wordCountLine(own.words.length, own.rejected.length)}
      />
      {parsed.words === 'built-in' && (
        <>
          <Field label="Number of words">
            <SegmentedControl
              aria-label="Number of words"
              fullWidth
              value={String(parsed.count)}
              data={SCRAMBLE_COUNTS.map((count) => ({
                value: String(count),
                label: String(count),
              }))}
              onChange={(value) => {
                const count = SCRAMBLE_COUNTS.find((candidate) => String(candidate) === value);
                if (count !== undefined) onChange({ ...parsed, count });
              }}
            />
          </Field>
          <Checkbox
            label="Show a hint with each word"
            checked={parsed.hints}
            onChange={(event) => {
              onChange({ ...parsed, hints: event.currentTarget.checked });
            }}
          />
        </>
      )}
    </Stack>
  );
}
