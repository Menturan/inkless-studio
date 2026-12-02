import { Chip, Group, SimpleGrid, Stack, Text, UnstyledButton } from '@mantine/core';
import { useState } from 'react';
import { Link } from 'react-router';
import { PUZZLE_GROUPS, type PuzzleGroup } from '../../puzzles/types';
import { SURFACES } from '../../theme';
import { puzzlePath, ROUTES } from '../routes';
import { Page } from '../ui/Page';
import { PuzzleHeader } from './PuzzleHeader';
import { SectionLabel } from '../ui/SectionLabel';
import { INK } from '../ui/styles';
import { availablePuzzles, GROUP_NAMES, type AvailablePuzzle } from './availablePuzzles';

type Filter = 'all' | PuzzleGroup;

function PuzzleCard({ entry }: { entry: AvailablePuzzle }) {
  const { puzzle, ui } = entry;
  return (
    <UnstyledButton
      component={Link}
      to={puzzlePath(puzzle.kind)}
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 6,
        padding: 10,
        borderRadius: 14,
        background: SURFACES.card,
        border: `1px solid ${SURFACES.line}`,
        color: INK,
      }}
    >
      <span
        aria-hidden
        style={{
          height: 70,
          borderRadius: 8,
          background: SURFACES.workspace,
          display: 'grid',
          placeItems: 'center',
        }}
      >
        <ui.Thumbnail />
      </span>
      <Text fw={600} size="sm" component="span">
        {puzzle.name}
      </Text>
      <Text size="xs" c={SURFACES.muted} component="span" lh={1.3}>
        {puzzle.blurb}
      </Text>
    </UnstyledButton>
  );
}

/** `/puzzles`: every puzzle that can be printed, filtered by group. */
export function PuzzlesPage() {
  const [filter, setFilter] = useState<Filter>('all');
  const entries = availablePuzzles();
  const filters: Filter[] = ['all', ...PUZZLE_GROUPS];
  const groups = PUZZLE_GROUPS.filter((group) => filter === 'all' || filter === group)
    .map((group) => ({ group, items: entries.filter((entry) => entry.puzzle.group === group) }))
    .filter(({ items }) => items.length > 0);

  return (
    <Page>
      <PuzzleHeader
        title="Puzzles & games"
        subtitle={`${String(entries.length)} to print`}
        backTo={ROUTES.home}
        backLabel="Back to Home"
      />
      <Stack gap="md">
        <Chip.Group
          multiple={false}
          value={filter}
          onChange={(value) => {
            const next = filters.find((candidate) => candidate === value);
            if (next !== undefined) setFilter(next);
          }}
        >
          <Group
            gap={8}
            wrap="nowrap"
            role="toolbar"
            aria-label="Filter puzzles"
            style={{ overflowX: 'auto', paddingBottom: 2 }}
          >
            {filters.map((candidate) => (
              <Chip key={candidate} value={candidate} variant="outline" size="sm">
                {candidate === 'all' ? 'All' : GROUP_NAMES[candidate]}
              </Chip>
            ))}
          </Group>
        </Chip.Group>
        {groups.map(({ group, items }) => (
          <Stack key={group} gap={8} component="section" aria-label={GROUP_NAMES[group]}>
            <SectionLabel>{GROUP_NAMES[group]}</SectionLabel>
            <SimpleGrid cols={2} spacing={8}>
              {items.map((entry) => (
                <PuzzleCard key={entry.puzzle.kind} entry={entry} />
              ))}
            </SimpleGrid>
          </Stack>
        ))}
      </Stack>
    </Page>
  );
}
