import { Paper, Stack } from '@mantine/core';
import type { ReactNode } from 'react';
import { SURFACES } from '../../theme';
import { SectionLabel } from '../ui/SectionLabel';

/** An uppercase label above a white card holding one group of settings. */
export function SettingsSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Stack gap={12} component="section" aria-label={title}>
      <SectionLabel>{title}</SectionLabel>
      <Paper p="md" radius="lg" withBorder style={{ borderColor: SURFACES.line }}>
        <Stack gap="md">{children}</Stack>
      </Paper>
    </Stack>
  );
}
