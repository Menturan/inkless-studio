import { Box, Group, Text, UnstyledButton } from '@mantine/core';
import { IconPhoto } from '@tabler/icons-react';
import { useNavigate } from 'react-router';
import { SURFACES } from '../../theme';
import type { ProjectSummary } from '../../storage';
import { editPath } from '../routes';
import { useObjectUrl } from '../ui/useObjectUrl';
import { describeEdited } from './describeEdited';
import { describeFormat } from './describeFormat';
import { ProjectMenu } from './ProjectMenu';

interface ProjectRowProps {
  project: ProjectSummary;
  now: Date;
}

/** One recent design: thumbnail, name, format and size, relative time, and its menu. */
export function ProjectRow({ project, now }: ProjectRowProps) {
  const navigate = useNavigate();
  const thumbnailUrl = useObjectUrl(project.thumbnail);
  const subtitle = `${describeFormat(project.format)} · ${describeEdited(project.updatedAt, now)}`;

  return (
    <Group
      gap={4}
      wrap="nowrap"
      style={{
        background: SURFACES.card,
        border: `1px solid ${SURFACES.line}`,
        borderRadius: 14,
        paddingRight: 4,
      }}
    >
      <UnstyledButton
        onClick={() => void navigate(editPath(project.id))}
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 14,
          flexGrow: 1,
          minWidth: 0,
          minHeight: 64,
          padding: 8,
          textAlign: 'left',
        }}
      >
        <Box
          w={48}
          h={48}
          bg={SURFACES.paper}
          style={{
            borderRadius: 8,
            flexShrink: 0,
            display: 'grid',
            placeItems: 'center',
            overflow: 'hidden',
          }}
        >
          {thumbnailUrl === null ? (
            <IconPhoto size={22} color={SURFACES.muted} aria-hidden />
          ) : (
            <img
              src={thumbnailUrl}
              alt=""
              style={{ width: '100%', height: '100%', objectFit: 'contain' }}
            />
          )}
        </Box>
        <Box style={{ minWidth: 0 }}>
          <Text fw={600} fz={15} truncate>
            {project.name}
          </Text>
          <Text fz={12} c={SURFACES.muted} truncate>
            {subtitle}
          </Text>
        </Box>
      </UnstyledButton>
      <ProjectMenu projectId={project.id} name={project.name} />
    </Group>
  );
}
