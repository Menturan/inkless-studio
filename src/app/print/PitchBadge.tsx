import { Box, Text } from '@mantine/core';

/** "pitch 28.0 mm": the distance from one copy to the next. */
export function PitchBadge({ pitchMm }: { pitchMm: number }) {
  return (
    <Box
      style={{ position: 'absolute', right: 14, top: 26, textAlign: 'right' }}
      aria-label="Pitch"
    >
      <Text ff="monospace" fz={10} c="ink.8" component="div">
        pitch
      </Text>
      <Text ff="monospace" fz={12} component="div">
        {(Math.round(pitchMm * 10) / 10).toFixed(1)} mm
      </Text>
    </Box>
  );
}
