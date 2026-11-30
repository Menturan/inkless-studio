import { createTheme, type MantineColorsTuple } from '@mantine/core';

/**
 * The look approved in the design mockup (paper and ink): a warm paper ground, ink black as
 * the primary colour, and cobalt used only for selection and links. Light scheme only in v1.
 */
export const THEME_COLOR = '#141414';
export const PAPER_COLOR = '#F6F4EF';

/** Named surface colours from the mockup, for places Mantine's palette doesn't cover. */
export const SURFACES = {
  /** Page background behind cards. */
  paper: '#F6F4EF',
  /** Editor workspace around the printed page. */
  workspace: '#ECE9E2',
  /** Card and sheet background. */
  card: '#FFFFFF',
  /** Hairlines and card borders. */
  line: '#E3DFD6',
  /** Secondary text on paper (≥ 4.5:1). */
  muted: '#5E5B55',
  /** Selection, handles and links. */
  selection: '#2D4BE0',
  /** Snap guide lines. */
  guide: '#E5484D',
  /** "Connected" status dot. */
  ok: '#1F8A4C',
} as const;

const ink: MantineColorsTuple = [
  '#F6F4EF',
  '#ECE9E2',
  '#E3DFD6',
  '#C9C5BC',
  '#A8A49B',
  '#8A867D',
  '#6E6A62',
  '#5E5B55',
  '#3F3C37',
  '#141414',
];

const cobalt: MantineColorsTuple = [
  '#EEF1FD',
  '#DDE3FB',
  '#BAC6F7',
  '#93A6F2',
  '#6F88EC',
  '#5370E7',
  '#2D4BE0',
  '#2440C4',
  '#1F37B0',
  '#172A85',
];

export const theme = createTheme({
  colors: { ink, cobalt },
  primaryColor: 'ink',
  primaryShade: 9,
  black: '#141414',
  white: '#FFFFFF',
  fontFamily: "'Inter Variable', system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif",
  fontFamilyMonospace: "'IBM Plex Mono', ui-monospace, 'SFMono-Regular', Menlo, monospace",
  headings: {
    fontFamily: "'Space Grotesk', 'Inter Variable', system-ui, sans-serif",
    fontWeight: '700',
  },
  radius: { xs: '6px', sm: '10px', md: '12px', lg: '16px', xl: '22px' },
  defaultRadius: 'md',
  cursorType: 'pointer',
});
