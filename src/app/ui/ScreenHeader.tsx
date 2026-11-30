import { ActionIcon, Group, Title } from '@mantine/core';
import { IconArrowLeft } from '@tabler/icons-react';
import { Link } from 'react-router';

interface ScreenHeaderProps {
  title: string;
  backTo: string;
  backLabel?: string;
}

/** Back arrow and title at the top of a sub-screen. */
export function ScreenHeader({ title, backTo, backLabel = 'Back' }: ScreenHeaderProps) {
  return (
    <Group gap="xs" py={12} wrap="nowrap">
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
      <Title order={1} fz={22} style={{ letterSpacing: '-0.01em' }}>
        {title}
      </Title>
    </Group>
  );
}
