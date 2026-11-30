import { Stack, Text } from '@mantine/core';
import type { ProjectListing } from '../../storage';
import { SURFACES } from '../../theme';
import { SectionLabel } from '../ui/SectionLabel';
import { CorruptProjectRow } from './CorruptProjectRow';
import { ProjectRow } from './ProjectRow';

/** The saved designs, newest first, with unreadable ones flagged. */
export function RecentList({ listing, now }: { listing: ProjectListing; now: Date }) {
  const empty = listing.projects.length === 0 && listing.corruptIds.length === 0;
  return (
    <Stack gap={12} component="section" aria-label="Recent designs">
      <SectionLabel>Recent</SectionLabel>
      {empty ? (
        <Text size="sm" c={SURFACES.muted}>
          Nothing here yet. Start a new design above, or pick a template.
        </Text>
      ) : (
        <Stack gap={10}>
          {listing.corruptIds.map((id) => (
            <CorruptProjectRow key={id} projectId={id} />
          ))}
          {listing.projects.map((project) => (
            <ProjectRow key={project.id} project={project} now={now} />
          ))}
        </Stack>
      )}
    </Stack>
  );
}
