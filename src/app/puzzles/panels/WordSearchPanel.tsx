import { SegmentedControl, Stack } from '@mantine/core';
import { wordSearchSettingsSchema } from '../../../puzzles/word-search/definition';
import { WORD_SEARCH_SIZES } from '../../../puzzles/word-search/generate';
import { parseOwnWords } from '../../../puzzles/words/own';
import { Field, WordSourceControls } from './WordSourceControls';
import { wordCountLine } from './wordCountLine';
import type { PuzzlePanelProps } from './types';

/** Word search settings: word source, language, topic or own words, and the grid size. */
export function WordSearchPanel({ settings, onChange }: PuzzlePanelProps) {
  const parsed = wordSearchSettingsSchema.parse(settings);
  const own = parseOwnWords(parsed.ownWords, parsed.language);
  return (
    <Stack gap="md">
      <WordSourceControls
        settings={parsed}
        onChange={onChange}
        ownLabel="Your words, one per line or with commas"
        ownHelper={wordCountLine(own.words.length, own.rejected.length)}
      />
      <Field label="Size">
        <SegmentedControl
          aria-label="Size"
          fullWidth
          value={String(parsed.size)}
          data={WORD_SEARCH_SIZES.map((size) => ({
            value: String(size),
            label: `${String(size)} × ${String(size)}`,
          }))}
          onChange={(value) => {
            const size = WORD_SEARCH_SIZES.find((candidate) => String(candidate) === value);
            if (size !== undefined) onChange({ ...parsed, size });
          }}
        />
      </Field>
    </Stack>
  );
}
