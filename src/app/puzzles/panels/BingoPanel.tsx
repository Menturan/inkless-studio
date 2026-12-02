import { Checkbox, SegmentedControl, Slider, Stack, Text, Textarea } from '@mantine/core';
import { bingoSettingsSchema, BINGO_CONTENTS } from '../../../puzzles/bingo/definition';
import { MAX_CARDS, MIN_WORDS, parseWords } from '../../../puzzles/bingo/generate';
import type { PuzzlePanelProps } from './types';

const CONTENT_LABELS = { numbers: 'Numbers 1–75', words: 'My words' } as const;

export function BingoPanel({ settings, onChange }: PuzzlePanelProps) {
  const current = bingoSettingsSchema.parse(settings);
  const wordCount = parseWords(current.words).words.length;
  return (
    <Stack gap="md">
      <Stack gap={4}>
        <Text size="sm" fw={600}>
          Content
        </Text>
        <SegmentedControl
          aria-label="Content"
          fullWidth
          value={current.content}
          data={BINGO_CONTENTS.map((content) => ({
            value: content,
            label: CONTENT_LABELS[content],
          }))}
          onChange={(value) => {
            onChange(bingoSettingsSchema.parse({ ...current, content: value }));
          }}
        />
      </Stack>
      {current.content === 'words' && (
        <Textarea
          label="Your words, one per line or with commas"
          description={
            wordCount >= MIN_WORDS
              ? `${String(wordCount)} words.`
              : `${String(wordCount)} words. You need at least ${String(MIN_WORDS)}; until then the cards use numbers.`
          }
          rows={6}
          resize="vertical"
          maxLength={5000}
          value={current.words}
          onChange={(event) => {
            onChange(bingoSettingsSchema.parse({ ...current, words: event.currentTarget.value }));
          }}
          styles={{ label: { fontWeight: 600, fontSize: 'var(--mantine-font-size-xs)' } }}
        />
      )}
      <Stack gap={4}>
        <Text size="sm" fw={600}>
          Cards: {current.cards}
        </Text>
        <Slider
          aria-label="Cards"
          min={1}
          max={MAX_CARDS}
          step={1}
          value={current.cards}
          onChange={(value) => {
            onChange(bingoSettingsSchema.parse({ ...current, cards: value }));
          }}
        />
      </Stack>
      <Checkbox
        label="Call list"
        description="Every number or word in random order, after the cards."
        checked={current.callList}
        onChange={(event) => {
          onChange(
            bingoSettingsSchema.parse({ ...current, callList: event.currentTarget.checked }),
          );
        }}
      />
    </Stack>
  );
}
