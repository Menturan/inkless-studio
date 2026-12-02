import { SegmentedControl, Stack, Text, Textarea } from '@mantine/core';
import { secretCodeSettingsSchema } from '../../../puzzles/secret-code/definition';
import { SYMBOL_SETS } from '../../../puzzles/secret-code/layout';
import { MAX_MESSAGE_LENGTH } from '../../../puzzles/secret-code/text';
import type { PuzzlePanelProps } from './types';

const SET_LABELS = { shapes: 'Shapes', numbers: 'Numbers', morse: 'Morse' } as const;

export function SecretCodePanel({ settings, onChange }: PuzzlePanelProps) {
  const current = secretCodeSettingsSchema.parse(settings);
  return (
    <Stack gap="md">
      <Textarea
        label="Your message"
        description={`${String(current.message.length)} / ${String(MAX_MESSAGE_LENGTH)}. Leave empty for a sample message.`}
        placeholder="Meet me at the tree"
        rows={3}
        maxLength={MAX_MESSAGE_LENGTH}
        value={current.message}
        onChange={(event) => {
          onChange(
            secretCodeSettingsSchema.parse({ ...current, message: event.currentTarget.value }),
          );
        }}
        styles={{ label: { fontWeight: 600, fontSize: 'var(--mantine-font-size-xs)' } }}
      />
      <Stack gap={4}>
        <Text size="sm" fw={600}>
          Symbols
        </Text>
        <SegmentedControl
          aria-label="Symbols"
          fullWidth
          value={current.symbols}
          data={SYMBOL_SETS.map((set) => ({ value: set, label: SET_LABELS[set] }))}
          onChange={(value) => {
            onChange(secretCodeSettingsSchema.parse({ ...current, symbols: value }));
          }}
        />
        <Text size="xs" c="dimmed">
          Shapes get a new random key for each code; numbers are A=1, B=2 and so on; Morse uses dots
          and dashes.
        </Text>
      </Stack>
    </Stack>
  );
}
