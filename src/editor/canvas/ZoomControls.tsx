import { ActionIcon, Group, Text } from '@mantine/core';
import { IconArrowsMaximize, IconMinus, IconPlus } from '@tabler/icons-react';
import { SURFACES } from '../../theme';

/** Zoom − / + and "fit" over the canvas; shows the zoom as a percentage. */
export function ZoomControls({
  zoom,
  onZoomIn,
  onZoomOut,
  onFit,
}: {
  zoom: number;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onFit: () => void;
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
      <Text ff="monospace" fz={12} w={44} ta="center" aria-label="Zoom level">
        {Math.round(zoom * 100)}%
      </Text>
      <ActionIcon variant="subtle" color="ink" size={44} aria-label="Zoom in" onClick={onZoomIn}>
        <IconPlus size={18} />
      </ActionIcon>
      <ActionIcon variant="subtle" color="ink" size={44} aria-label="Fit to screen" onClick={onFit}>
        <IconArrowsMaximize size={18} />
      </ActionIcon>
    </Group>
  );
}
