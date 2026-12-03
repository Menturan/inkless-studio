import { Box, Loader } from '@mantine/core';
import { Navigate, useParams, useSearchParams } from 'react-router';
import { recordPuzzlePrint, usePuzzleRow, updatePuzzleRow } from '../../storage';
import { friendlyError } from '../errors/friendlyError';
import { showError } from '../notify';
import { PrintScreen } from '../print/PrintScreen';
import { puzzlePath } from '../routes';
import { availablePuzzle } from './availablePuzzles';
import { defaultPuzzleRow } from './defaultPuzzleRow';
import { usePuzzlePrintStore } from './puzzlePrintStore';

/** `/puzzles/:kind/print[?part=answers]`: the print screen for the composed puzzle. */
export function PuzzlePrintRoute() {
  const { kind = '' } = useParams();
  const [params] = useSearchParams();
  const part = params.get('part') === 'answers' ? 'answers' : 'puzzle';
  const pending = usePuzzlePrintStore((store) => store.pending);
  const row = usePuzzleRow(kind);
  const entry = availablePuzzle(kind);

  if (entry === undefined || pending?.kind !== kind || pending.part !== part) {
    return <Navigate to={puzzlePath(kind)} replace />;
  }
  if (row === undefined) {
    return (
      <Box p="xl" ta="center">
        <Loader color="ink.9" />
      </Box>
    );
  }
  const stored = row ?? defaultPuzzleRow(entry.puzzle);
  return (
    <PrintScreen
      design={pending.content}
      backTo={pending.backTo ?? puzzlePath(kind)}
      backLabel={pending.backTo === undefined ? 'Back to the puzzle' : 'Back to the answers'}
      onPrinted={() => {
        recordPuzzlePrint({ ...pending.snapshot, label: pending.label }).catch((error: unknown) => {
          showError(friendlyError(error));
        });
      }}
      initialPrintSettings={{ ...stored.printSettings, copies: 1 }}
      onRemember={(patch) => {
        const { darkness = stored.printSettings.darkness, mode = stored.printSettings.mode } =
          patch;
        updatePuzzleRow(kind, { printSettings: { darkness, mode } }, stored).catch(
          (error: unknown) => {
            showError(friendlyError(error));
          },
        );
      }}
    />
  );
}
