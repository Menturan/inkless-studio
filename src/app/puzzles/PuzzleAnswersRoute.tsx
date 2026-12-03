import { Alert, Button, Stack } from '@mantine/core';
import { useMemo } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router';
import { friendlyError } from '../errors/friendlyError';
import { showError } from '../notify';
import { geometryFor } from '../print/buildPrintJob';
import { usePrinterStore } from '../printer/printerStore';
import { puzzleAnswersPath, puzzlePrintPath, ROUTES } from '../routes';
import { parseAnswersPayload, type ParsedAnswersLink } from './answersLink';
import { composePayload, snapshotFromPayload } from './composeForPage';
import styles from './PuzzlePage.module.css';
import { PuzzleHeader } from './PuzzleHeader';
import { PuzzlePreview } from './PuzzlePreview';
import { usePuzzlePrintStore } from './puzzlePrintStore';

/** `/puzzles/:kind/answers?p=…`: the answers of a printed puzzle, opened from its QR code. */
export function PuzzleAnswersRoute() {
  const { kind = '' } = useParams();
  const [params] = useSearchParams();
  const encoded = params.get('p') ?? '';
  const parsed = useMemo(() => parseAnswersPayload(kind, encoded), [kind, encoded]);
  if (parsed === null) return <NotOpenable />;
  if (!parsed.entry.puzzle.hasAnswers) return <NotOpenable />;
  return <Answers kind={kind} encoded={encoded} parsed={parsed} />;
}

function NotOpenable() {
  return (
    <Stack p="lg" gap="md" maw={480} mx="auto">
      <Alert color="red" role="alert">
        This QR code is not from a puzzle this app can open.
      </Alert>
      <Button component={Link} to={ROUTES.puzzles} color="ink.9" radius={12} h={44}>
        Go to Puzzles
      </Button>
    </Stack>
  );
}

interface AnswersProps {
  kind: string;
  encoded: string;
  parsed: ParsedAnswersLink;
}

function Answers({ kind, encoded, parsed }: AnswersProps) {
  const { entry, payload } = parsed;
  const { puzzle } = entry;
  const navigate = useNavigate();
  const connection = usePrinterStore((store) => store.connection);
  const setPending = usePuzzlePrintStore((store) => store.setPending);
  const geometry = geometryFor(connection);
  const { printableWidthDots, dotsPerMm } = geometry;

  const composition = useMemo(() => {
    try {
      return {
        composed: composePayload(puzzle, payload, { printableWidthDots, dotsPerMm }, 'answers'),
        error: null,
      };
    } catch (error) {
      return { composed: null, error: friendlyError(error) };
    }
  }, [puzzle, payload, printableWidthDots, dotsPerMm]);

  const print = (part: 'puzzle' | 'answers') => {
    try {
      const composed = composePayload(puzzle, payload, geometry, part);
      setPending({
        kind,
        part,
        content: composed.content,
        snapshot: snapshotFromPayload(puzzle, payload),
        label: composed.label,
        backTo: `${puzzleAnswersPath(kind)}?p=${encoded}`,
      });
      void navigate(puzzlePrintPath(kind, part));
    } catch (error) {
      showError(friendlyError(error));
    }
  };

  const label = composition.composed?.label ?? '';
  const title = payload.heading.trim() === '' ? puzzle.name : payload.heading;
  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <PuzzleHeader
          title={`${puzzle.name} · answers`}
          subtitle="From a printed puzzle"
          backTo={ROUTES.puzzles}
          backLabel="Back to the puzzles"
        />
      </div>
      <div className={styles.body}>
        <PuzzlePreview content={composition.composed?.content ?? null} geometry={geometry} />
        <div className={styles.panel}>
          <Stack gap={14}>
            <Alert color="blue" variant="light" title={`Answers for "${title}"`}>
              {label === '' ? puzzle.name : `${puzzle.name}, ${label}`}. Check your solution, print
              the answers, or print the same puzzle for yourself.
            </Alert>
            {composition.error !== null && (
              <Alert color="red" role="alert" title="The answers couldn't be made">
                {composition.error}
              </Alert>
            )}
            <Button
              color="ink.9"
              radius={12}
              h={44}
              onClick={() => {
                print('answers');
              }}
            >
              Print the answers
            </Button>
            <Button
              variant="default"
              radius={12}
              h={44}
              onClick={() => {
                print('puzzle');
              }}
            >
              Print this puzzle
            </Button>
          </Stack>
        </div>
      </div>
    </div>
  );
}
