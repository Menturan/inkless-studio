import { Box, Button, Loader } from '@mantine/core';
import { useDebouncedValue } from '@mantine/hooks';
import { useMemo, useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router';
import type { PuzzleRow } from '../../storage';
import { usePuzzleRow } from '../../storage';
import { friendlyError } from '../errors/friendlyError';
import { showError } from '../notify';
import { geometryFor } from '../print/buildPrintJob';
import { usePrinterStore } from '../printer/printerStore';
import { puzzlePrintPath, ROUTES } from '../routes';
import { availablePuzzle, type AvailablePuzzle } from './availablePuzzles';
import { CodeModal } from './CodeModal';
import { composeRow } from './composeForPage';
import { defaultPuzzleRow } from './defaultPuzzleRow';
import styles from './PuzzlePage.module.css';
import { PuzzleHeader } from './PuzzleHeader';
import { PuzzlePreview } from './PuzzlePreview';
import { usePuzzlePrintStore } from './puzzlePrintStore';
import { PuzzleSettings } from './PuzzleSettings';
import { usePuzzleForm } from './usePuzzleForm';

const PREVIEW_DEBOUNCE_MS = 250;

/** `/puzzles/:kind`: live preview of the print with the settings below. */
export function PuzzlePage() {
  const { kind = '' } = useParams();
  const entry = availablePuzzle(kind);
  if (entry === undefined) return <Navigate to={ROUTES.puzzles} replace />;
  return <PuzzleLoader key={kind} entry={entry} />;
}

function PuzzleLoader({ entry }: { entry: AvailablePuzzle }) {
  const stored = usePuzzleRow(entry.puzzle.kind);
  // Read once: later saves must not reset what is being typed.
  const [initial, setInitial] = useState<{ row: PuzzleRow; stored: boolean } | null>(null);
  if (initial === null && stored !== undefined) {
    setInitial({ row: stored ?? defaultPuzzleRow(entry.puzzle), stored: stored !== null });
  }
  if (initial === null) {
    return (
      <Box p="xl" ta="center">
        <Loader color="ink.9" />
      </Box>
    );
  }
  return <PuzzleEditor entry={entry} initial={initial.row} stored={initial.stored} />;
}

interface PuzzleEditorProps {
  entry: AvailablePuzzle;
  initial: PuzzleRow;
  stored: boolean;
}

function PuzzleEditor({ entry, initial, stored }: PuzzleEditorProps) {
  const { puzzle } = entry;
  const navigate = useNavigate();
  const connection = usePrinterStore((store) => store.connection);
  const setPending = usePuzzlePrintStore((store) => store.setPending);
  const form = usePuzzleForm(puzzle, initial, stored);
  const { row } = form;
  const [pickingCode, setPickingCode] = useState(false);
  const geometry = geometryFor(connection);
  const { printableWidthDots, dotsPerMm } = geometry;

  const [settled] = useDebouncedValue(row, PREVIEW_DEBOUNCE_MS);
  const composition = useMemo(() => {
    try {
      const composed = composeRow(puzzle, settled, { printableWidthDots, dotsPerMm }, 'puzzle');
      return { composed, error: null };
    } catch (error) {
      return { composed: null, error: friendlyError(error) };
    }
  }, [puzzle, settled, printableWidthDots, dotsPerMm]);

  const print = (part: 'puzzle' | 'answers') => {
    try {
      const composed = composeRow(puzzle, row, geometry, part);
      setPending({ kind: puzzle.kind, part, content: composed.content });
      void navigate(puzzlePrintPath(puzzle.kind, part));
    } catch (error) {
      showError(friendlyError(error));
    }
  };

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <PuzzleHeader
          title={puzzle.name}
          subtitle={
            composition.composed === null
              ? 'Strip'
              : `Strip · ${String(Math.round(composition.composed.lengthMm))} mm`
          }
          backTo={ROUTES.puzzles}
          backLabel="Back to the puzzles"
          action={
            <Button
              color="ink.9"
              radius={12}
              h={44}
              onClick={() => {
                print('puzzle');
              }}
            >
              Print
            </Button>
          }
        />
      </div>
      <div className={styles.body}>
        <PuzzlePreview content={composition.composed?.content ?? null} geometry={geometry} />
        <div className={styles.panel}>
          <PuzzleSettings
            entry={entry}
            row={row}
            notes={composition.composed?.notes ?? []}
            error={composition.error}
            onChange={form.change}
            onNewPuzzle={form.newPuzzle}
            onEditCode={() => {
              setPickingCode(true);
            }}
            onPrintAnswers={() => {
              print('answers');
            }}
          />
        </div>
      </div>
      <CodeModal
        opened={pickingCode}
        currentCode={row.code}
        onClose={() => {
          setPickingCode(false);
        }}
        onSubmit={(code) => {
          setPickingCode(false);
          form.change({ code });
        }}
      />
    </div>
  );
}
