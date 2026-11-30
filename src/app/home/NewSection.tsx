import { SimpleGrid, Stack, Text, UnstyledButton } from '@mantine/core';
import { IconPhoto, IconRectangle, IconTag, IconTicket } from '@tabler/icons-react';
import type { ReactNode } from 'react';
import { SURFACES } from '../../theme';
import { INK } from '../ui/styles';
import { SectionLabel } from '../ui/SectionLabel';

interface FormatButtonProps {
  icon: ReactNode;
  label: string;
  hint: string;
  primary?: boolean;
  onClick: () => void;
}

function FormatButton({ icon, label, hint, primary = false, onClick }: FormatButtonProps) {
  return (
    <UnstyledButton
      onClick={onClick}
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 8,
        padding: '14px 6px',
        textAlign: 'center',
        minHeight: 44,
        borderRadius: 16,
        background: primary ? INK : SURFACES.card,
        color: primary ? SURFACES.paper : INK,
        border: primary ? 'none' : `1px solid ${SURFACES.line}`,
      }}
    >
      {icon}
      <Text fw={600} size="sm" inherit>
        {label}
      </Text>
      <Text size="xs" c={primary ? '#C9C5BC' : SURFACES.muted}>
        {hint}
      </Text>
    </UnstyledButton>
  );
}

interface NewSectionProps {
  onStrip: () => void;
  onLabel: () => void;
  onBanner: () => void;
  onPhoto: () => void;
}

/** The ways to start a design: the three formats, or a strip from a photo. */
export function NewSection({ onStrip, onLabel, onBanner, onPhoto }: NewSectionProps) {
  return (
    <Stack gap={12} component="section" aria-label="New design">
      <SectionLabel>New</SectionLabel>
      <SimpleGrid cols={4} spacing={8}>
        <FormatButton
          primary
          icon={<IconTicket size={30} aria-hidden />}
          label="Strip"
          hint="Any length"
          onClick={onStrip}
        />
        <FormatButton
          icon={<IconTag size={30} aria-hidden />}
          label="Label"
          hint="Stickers & tags"
          onClick={onLabel}
        />
        <FormatButton
          icon={<IconRectangle size={30} aria-hidden />}
          label="Banner"
          hint="Text along strip"
          onClick={onBanner}
        />
        <FormatButton
          icon={<IconPhoto size={30} aria-hidden />}
          label="Photo"
          hint="From a picture"
          onClick={onPhoto}
        />
      </SimpleGrid>
    </Stack>
  );
}
