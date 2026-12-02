import { ActionIcon, Box, Group, Text, Title } from '@mantine/core';
import { IconArrowLeft } from '@tabler/icons-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { SURFACES } from '../../theme';

interface PuzzleHeaderProps {
  title: string;
  subtitle: string;
  backTo: string;
  backLabel: string;
  /** A button on the right, e.g. Print. */
  action?: ReactNode;
}

/** Back arrow, title with a small line under it, and an optional action. */
export function PuzzleHeader({ title, subtitle, backTo, backLabel, action }: PuzzleHeaderProps) {
  return (
    <Group gap="xs" py={10} wrap="nowrap">
      <ActionIcon
        component={Link}
        to={backTo}
        variant="subtle"
        color="ink.9"
        size={44}
        radius={12}
        aria-label={backLabel}
      >
        <IconArrowLeft size={22} />
      </ActionIcon>
      <Box style={{ flex: 1, minWidth: 0 }}>
        <Title order={1} fz={17} ff="heading" style={{ letterSpacing: '-0.01em' }}>
          {title}
        </Title>
        <Text size="xs" c={SURFACES.muted}>
          {subtitle}
        </Text>
      </Box>
      {action}
    </Group>
  );
}
