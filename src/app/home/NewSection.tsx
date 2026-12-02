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

interface WideButtonProps {
  art: ReactNode;
  label: string;
  hint: string;
  onClick: () => void;
}

function WideButton({ art, label, hint, onClick }: WideButtonProps) {
  return (
    <UnstyledButton
      onClick={onClick}
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 10,
        padding: 10,
        minHeight: 44,
        borderRadius: 16,
        background: SURFACES.card,
        color: INK,
        border: `1px solid ${SURFACES.line}`,
      }}
    >
      <span
        aria-hidden
        style={{
          width: 40,
          height: 40,
          flex: 'none',
          borderRadius: 10,
          background: SURFACES.workspace,
          display: 'grid',
          placeItems: 'center',
        }}
      >
        {art}
      </span>
      <span>
        <Text fw={600} size="sm" inherit display="block">
          {label}
        </Text>
        <Text size="xs" c={SURFACES.muted} display="block">
          {hint}
        </Text>
      </span>
    </UnstyledButton>
  );
}

/** An empty sudoku-like grid: 3 × 3 boxes of 3 × 3 cells. */
function PuzzleGridArt() {
  const cells = [1, 2, 4, 5, 7, 8].map((n) => (n * 30) / 9);
  return (
    <svg width="28" height="28" viewBox="0 0 30 30" fill="none" stroke={INK} aria-hidden>
      {cells.map((at) => (
        <g key={at} strokeWidth="0.5">
          <path d={`M${String(at)} 1V29`} />
          <path d={`M1 ${String(at)}H29`} />
        </g>
      ))}
      <rect x="1" y="1" width="28" height="28" strokeWidth="1.6" />
      <path d="M10.33 1V29M19.67 1V29M1 10.33H29M1 19.67H29" strokeWidth="1.6" />
    </svg>
  );
}

interface NewSectionProps {
  onStrip: () => void;
  onLabel: () => void;
  onBanner: () => void;
  onPhoto: () => void;
  onPuzzles: () => void;
}

/** The ways to start: the three formats, then a strip from a photo, or puzzles to print. */
export function NewSection({ onStrip, onLabel, onBanner, onPhoto, onPuzzles }: NewSectionProps) {
  return (
    <Stack gap={12} component="section" aria-label="New design">
      <SectionLabel>New</SectionLabel>
      <SimpleGrid cols={3} spacing={8}>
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
      </SimpleGrid>
      <SimpleGrid cols={2} spacing={8}>
        <WideButton
          art={<IconPhoto size={26} aria-hidden />}
          label="Photo"
          hint="From a picture"
          onClick={onPhoto}
        />
        <WideButton art={<PuzzleGridArt />} label="Puzzles" hint="19 games" onClick={onPuzzles} />
      </SimpleGrid>
    </Stack>
  );
}
