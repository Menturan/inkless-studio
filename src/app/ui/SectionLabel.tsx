import { Title } from '@mantine/core';
import type { ReactNode } from 'react';
import { SURFACES } from '../../theme';

/** Uppercase section heading used on every screen. */
export function SectionLabel({ children }: { children: ReactNode }) {
  return (
    <Title
      order={2}
      fz={15}
      fw={700}
      c={SURFACES.muted}
      style={{ letterSpacing: '0.04em', textTransform: 'uppercase' }}
    >
      {children}
    </Title>
  );
}
