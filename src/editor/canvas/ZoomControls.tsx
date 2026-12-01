import { ActionIcon, Group, Text, UnstyledButton } from '@mantine/core';
import { IconArrowsMaximize, IconMinus, IconPlus } from '@tabler/icons-react';
import { SURFACES } from '../../theme';

/**
 * Zoom − / + , "fit" and "actual size" (1:1) over the canvas; shows the zoom as a percentage, or
 * "1:1" while the page is at its real size.
 */
export function ZoomControls({
  zoom,
  actualSize,
  onZoomIn,
  onZoomOut,
  onFit,
  onActualSize,
}: {
  zoom: number;
  /** The page is shown at its real size on this screen. */
  actualSize: boolean;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onFit: () => void;
  onActualSize: () => void;
}) {
  return (
    <Group
      gap={4}
      wrap="nowrap"
      p={4}
      style={{
        position: 'absolute',
        right: 12,
        bottom: 12,
        background: SURFACES.card,
        border: `1px solid ${SURFACES.line}`,
        borderRadius: 12,
      }}
    >
      <ActionIcon variant="subtle" color="ink" size={44} aria-label="Zoom out" onClick={onZoomOut}>
        <IconMinus size={18} />
      </ActionIcon>
      <Text
        ff="monospace"
        fz={12}
        w={44}
        ta="center"
        fw={actualSize ? 600 : undefined}
        c={actualSize ? '#1F37B0' : undefined}
        aria-label="Zoom level"
      >
        {actualSize ? '1:1' : `${String(Math.round(zoom * 100))}%`}
      </Text>
      <ActionIcon variant="subtle" color="ink" size={44} aria-label="Zoom in" onClick={onZoomIn}>
        <IconPlus size={18} />
      </ActionIcon>
      <ActionIcon variant="subtle" color="ink" size={44} aria-label="Fit to screen" onClick={onFit}>
        <IconArrowsMaximize size={18} />
      </ActionIcon>
      <UnstyledButton
        aria-label="Actual size"
        aria-pressed={actualSize}
        onClick={onActualSize}
        style={{
          width: 44,
          height: 44,
          borderRadius: 8,
          textAlign: 'center',
          fontFamily: 'var(--mantine-font-family-monospace)',
          fontSize: 13,
          fontWeight: 600,
          background: actualSize ? SURFACES.selection : 'transparent',
          color: actualSize ? '#FFFFFF' : undefined,
        }}
      >
        1:1
      </UnstyledButton>
    </Group>
  );
}
