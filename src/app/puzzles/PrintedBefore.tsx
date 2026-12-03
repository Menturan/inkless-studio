import { Button, Stack, Text } from '@mantine/core';
import type { PuzzleHistoryRow } from '../../storage';
import { SURFACES } from '../../theme';
import { SectionLabel } from '../ui/SectionLabel';
import type { AvailablePuzzle } from './availablePuzzles';
import styles from './PrintedBefore.module.css';
import { formatPrintedAt } from './printedTime';

interface PrintedBeforeProps {
  entry: AvailablePuzzle;
  /** Newest first; `undefined` while loading. */
  history: PuzzleHistoryRow[] | undefined;
  /** Tap on the row: open it on the page. */
  onOpen: (row: PuzzleHistoryRow) => void;
  /** The buttons: compose from the snapshot and go to the print screen. */
  onPrint: (row: PuzzleHistoryRow, part: 'puzzle' | 'answers') => void;
}

/** The puzzles printed before, with a button to print each again or print its answers. */
export function PrintedBefore({ entry, history, onOpen, onPrint }: PrintedBeforeProps) {
  if (history === undefined || history.length === 0) return null;
  const { puzzle, ui } = entry;
  const now = new Date();
  return (
    <Stack gap={8} component="section" aria-label="Printed before">
      <SectionLabel>Printed before</SectionLabel>
      <ul className={styles.list}>
        {history.map((row) => {
          const title = row.heading.trim() === '' ? puzzle.name : row.heading;
          const when = formatPrintedAt(row.printedAt, now);
          const details = [row.label, when].filter((part) => part !== '').join(' · ');
          return (
            <li key={row.id} className={styles.row}>
              <button
                type="button"
                className={styles.open}
                onClick={() => {
                  onOpen(row);
                }}
              >
                <span className={styles.mini} aria-hidden>
                  <ui.Thumbnail />
                </span>
                <span className={styles.text}>
                  <span className={styles.title}>{title}</span>
                  <span className={styles.when}>{details}</span>
                </span>
              </button>
              <span className={styles.actions}>
                <Button
                  variant="default"
                  radius={10}
                  size="compact-sm"
                  aria-label={`Print again: ${title}`}
                  onClick={() => {
                    onPrint(row, 'puzzle');
                  }}
                >
                  Print again
                </Button>
                {puzzle.hasAnswers && (
                  <Button
                    variant="default"
                    radius={10}
                    size="compact-sm"
                    aria-label={`Answers: ${title}`}
                    onClick={() => {
                      onPrint(row, 'answers');
                    }}
                  >
                    Answers
                  </Button>
                )}
              </span>
            </li>
          );
        })}
      </ul>
      <Text size="xs" c={SURFACES.muted}>
        The 20 latest are kept on this phone.
      </Text>
    </Stack>
  );
}
