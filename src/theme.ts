import { createTheme } from '@mantine/core';

/** Neutral ink-black brand colour and the paper-white page background (see vite.config.ts). */
export const THEME_COLOR = '#141414';
export const PAPER_COLOR = '#F6F4EF';

/** Minimal placeholder theme: final branding comes later. */
export const theme = createTheme({
  primaryColor: 'dark',
  primaryShade: 9,
  fontFamily: "'Inter Variable', system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif",
  defaultRadius: 'md',
});
