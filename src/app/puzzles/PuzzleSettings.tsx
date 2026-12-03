import {
  Alert,
  Button,
  Checkbox,
  Group,
  SegmentedControl,
  Stack,
  Text,
  TextInput,
} from '@mantine/core';
import { IconRefresh } from '@tabler/icons-react';
import type { ReactNode } from 'react';
import { SURFACES } from '../../theme';
import type { AnswersMode } from '../../puzzles/types';
import type { PuzzleRow } from '../../storage';
import type { AvailablePuzzle } from './availablePuzzles';

export type PuzzleChange = Partial<Omit<PuzzleRow, 'kind'>>;

interface PuzzleSettingsProps {
  entry: AvailablePuzzle;
  row: PuzzleRow;
  notes: string[];
  /** Why the puzzle could not be made, or null. */
  error: string | null;
  onChange: (patch: PuzzleChange, options?: { debounce: boolean }) => void;
  onNewPuzzle: () => void;
  onPrintAnswers: () => void;
  /** The "Printed before" section, shown after the settings and before "How to play". */
  printedBefore?: ReactNode;
}

const ANSWER_OPTIONS: { value: AnswersMode; label: string }[] = [
  { value: 'none', label: 'None' },
  { value: 'separate', label: 'Separate' },
  { value: 'bottom', label: 'At the bottom' },
];

const ANSWER_HINTS: Record<AnswersMode, string> = {
  none: 'No answers are printed.',
  separate: 'The Print answers button prints the solution on its own strip.',
  bottom: 'A small solution after a tear line, to tear off before handing it over.',
};

function Label({ children }: { children: string }) {
  return (
    <Text fw={600} size="xs" component="span">
      {children}
    </Text>
  );
}

/** The settings below (or beside) the preview, in the order of the spec. */
export function PuzzleSettings({
  entry,
  row,
  notes,
  error,
  onChange,
  onNewPuzzle,
  onPrintAnswers,
  printedBefore,
}: PuzzleSettingsProps) {
  const { puzzle, ui } = entry;
  return (
    <Stack gap={14}>
      <ui.Panel
        settings={row.settings}
        onChange={(settings) => {
          onChange({ settings });
        }}
      />

      <Group gap={8} align="center">
        <Button
          variant="default"
          radius={12}
          size="sm"
          leftSection={<IconRefresh size={16} aria-hidden />}
          onClick={onNewPuzzle}
        >
          New puzzle
        </Button>
        <Text size="xs" c={SURFACES.muted} style={{ flex: 1, minWidth: 0 }}>
          Shuffles a new one with the same settings.
        </Text>
      </Group>

      <TextInput
        label="Heading"
        value={row.heading}
        onChange={(event) => {
          onChange({ heading: event.currentTarget.value }, { debounce: true });
        }}
      />
      <TextInput
        label="Text at the bottom"
        value={row.footer}
        onChange={(event) => {
          onChange({ footer: event.currentTarget.value }, { debounce: true });
        }}
      />
      <Checkbox
        label="Print the rules"
        description="A short how-to box above the puzzle, in the print language."
        color="ink.9"
        checked={row.printRules}
        onChange={(event) => {
          onChange({ printRules: event.currentTarget.checked });
        }}
      />

      {puzzle.hasAnswers && (
        <Stack gap={6}>
          <Label>Answers</Label>
          <SegmentedControl
            aria-label="Answers"
            fullWidth
            value={row.answers}
            data={ANSWER_OPTIONS}
            onChange={(value) => {
              const answers = ANSWER_OPTIONS.find((option) => option.value === value);
              if (answers !== undefined) onChange({ answers: answers.value });
            }}
          />
          <Text size="xs" c={SURFACES.muted}>
            {ANSWER_HINTS[row.answers]}
          </Text>
          {row.answers === 'separate' && (
            <Button variant="default" radius={12} size="sm" onClick={onPrintAnswers}>
              Print answers
            </Button>
          )}
        </Stack>
      )}

      {puzzle.hasAnswers && row.answers !== 'bottom' && (
        <Checkbox
          label="QR code for the answers"
          description="Scan the strip with a phone camera to see the answers."
          color="ink.9"
          checked={row.answersQr}
          onChange={(event) => {
            onChange({ answersQr: event.currentTarget.checked });
          }}
        />
      )}

      {error !== null && (
        <Alert color="red" role="alert" title="The puzzle couldn't be made">
          {error}
        </Alert>
      )}

      {notes.length > 0 && (
        <Stack gap={2} role="status">
          {notes.map((note) => (
            <Text key={note} size="xs" c={SURFACES.muted}>
              {note}
            </Text>
          ))}
        </Stack>
      )}

      {printedBefore}

      <details
        style={{
          background: SURFACES.card,
          border: `1px solid ${SURFACES.line}`,
          borderRadius: 12,
          padding: '10px 12px',
        }}
      >
        <summary style={{ fontWeight: 600, fontSize: 13, cursor: 'pointer' }}>How to play</summary>
        <Text size="xs" c={SURFACES.muted} mt={6} lh={1.45}>
          {puzzle.howTo}
        </Text>
      </details>
    </Stack>
  );
}
