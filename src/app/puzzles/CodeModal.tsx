import { Button, Group, Modal, Stack, Text, TextInput } from '@mantine/core';
import { useState } from 'react';
import { normalizePuzzleCode, PUZZLE_CODE_LENGTH } from '../../puzzles/code';

interface CodeModalProps {
  opened: boolean;
  currentCode: string;
  onClose: () => void;
  onSubmit: (code: string) => void;
}

/** A small dialog to type a puzzle code; the same code always gives the same puzzle. */
export function CodeModal({ opened, currentCode, onClose, onSubmit }: CodeModalProps) {
  const [value, setValue] = useState('');
  const [error, setError] = useState<string | null>(null);

  const submit = () => {
    const code = normalizePuzzleCode(value);
    if (code === null) {
      setError(
        `A code has ${String(PUZZLE_CODE_LENGTH)} letters or digits, without 0, O, 1 and I.`,
      );
      return;
    }
    setValue('');
    setError(null);
    onSubmit(code);
  };

  return (
    <Modal opened={opened} onClose={onClose} title="Enter a puzzle code" centered size="sm">
      <form
        onSubmit={(event) => {
          event.preventDefault();
          submit();
        }}
      >
        <Stack gap="sm">
          <Text size="sm">
            Type the code printed on a puzzle to make the very same one again. This puzzle is{' '}
            {currentCode}.
          </Text>
          <TextInput
            label="Puzzle code"
            value={value}
            error={error}
            data-autofocus
            autoCapitalize="characters"
            autoComplete="off"
            onChange={(event) => {
              setValue(event.currentTarget.value);
              setError(null);
            }}
          />
          <Group justify="flex-end" gap="xs">
            <Button variant="default" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" color="ink.9">
              Use code
            </Button>
          </Group>
        </Stack>
      </form>
    </Modal>
  );
}
