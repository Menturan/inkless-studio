import { Box } from '@mantine/core';
import type { ReactNode } from 'react';
import { SURFACES } from '../../theme';

interface PageProps {
  children: ReactNode;
  /** Content width on desktop in px. */
  width?: number;
}

/** Full-bleed paper background with the content centred and capped on wide screens. */
export function Page({ children, width = 560 }: PageProps) {
  return (
    <Box bg={SURFACES.paper} mih="100dvh">
      <Box maw={width} mx="auto" px={20} pb={24} pt={8}>
        {children}
      </Box>
    </Box>
  );
}
