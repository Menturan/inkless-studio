import { Box, Button, Loader } from '@mantine/core';
import { useDebouncedValue } from '@mantine/hooks';
import { useMemo, useRef, useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router';
import type { PuzzleHistoryRow, PuzzleRow, PuzzleSnapshot } from '../../storage';
import { usePuzzleHistory, usePuzzleRow } from '../../storage';
import { currentTemplateLocale } from '../../templates/locale';
import { friendlyError } from '../errors/friendlyError';
import { showError } from '../notify';
import { geometryFor } from '../print/buildPrintJob';
import { usePrinterStore } from '../printer/printerStore';
import { puzzlePrintPath, ROUTES } from '../routes';
import { availablePuzzle, type AvailablePuzzle } from './availablePuzzles';
import { composeRow, composeSnapshot, snapshotFromRow } from './composeForPage';
import { defaultPuzzleRow } from './defaultPuzzleRow';
import styles from './PuzzlePage.module.css';
import { PrintedBefore } from './PrintedBefore';
import { PuzzleHeader } from './PuzzleHeader';
import { PuzzlePreview } from './PuzzlePreview';
import { usePuzzlePrintStore } from './puzzlePrintStore';
import { PuzzleSettings } from './PuzzleSettings';
import { usePuzzleForm } from './usePuzzleForm';

const PREVIEW_DEBOUNCE_MS = 250;

/** The history row without its bookkeeping (id, time, label). */
function snapshotFromHistory(printed: PuzzleHistoryRow): PuzzleSnapshot {
  return {
    kind: printed.kind,
    settings: printed.settings,
    heading: printed.heading,
    footer: printed.footer,
    printRules: printed.printRules,
    answers: printed.answers,
    answersQr: printed.answersQr,
    code: printed.code,
    locale: printed.locale,
  };
}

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
  const history = usePuzzleHistory(puzzle.kind);
  const panelRef = useRef<HTMLDivElement>(null);
  const form = usePuzzleForm(puzzle, initial, stored);
  const { row } = form;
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

  const printSnapshot = (snapshot: PuzzleSnapshot, part: 'puzzle' | 'answers') => {
    try {
      const composed = composeSnapshot(puzzle, snapshot, geometry, part);
      setPending({
        kind: puzzle.kind,
        part,
        content: composed.content,
        snapshot,
        label: composed.label,
      });
      void navigate(puzzlePrintPath(puzzle.kind, part));
    } catch (error) {
      showError(friendlyError(error));
    }
  };
  const print = (part: 'puzzle' | 'answers') => {
    printSnapshot(snapshotFromRow(row, currentTemplateLocale()), part);
  };
  const openPrinted = (printed: PuzzleHistoryRow) => {
    form.change({
      settings: printed.settings,
      heading: printed.heading,
      footer: printed.footer,
      printRules: printed.printRules,
      answers: printed.answers,
      answersQr: printed.answersQr,
      code: printed.code,
    });
    // The settings panel is the scrolling part of the page; back to its top, under the preview.
    panelRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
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
        <div className={styles.panel} ref={panelRef}>
          <PuzzleSettings
            entry={entry}
            row={row}
            notes={composition.composed?.notes ?? []}
            error={composition.error}
            onChange={form.change}
            onNewPuzzle={form.newPuzzle}
            onPrintAnswers={() => {
              print('answers');
            }}
            printedBefore={
              <PrintedBefore
                entry={entry}
                history={history}
                onOpen={openPrinted}
                onPrint={(printed, part) => {
                  printSnapshot(snapshotFromHistory(printed), part);
                }}
              />
            }
          />
        </div>
      </div>
    </div>
  );
}
