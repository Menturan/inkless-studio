import {
  ActionIcon,
  Box,
  Button,
  Drawer,
  Group,
  Modal,
  SegmentedControl,
  Slider,
  Stack,
  Text,
} from '@mantine/core';
import { useElementSize, useMediaQuery } from '@mantine/hooks';
import { IconMinus, IconPlus } from '@tabler/icons-react';
import { useState } from 'react';
import { SURFACES } from '../../theme';
import {
  ASSUMED_PX_PER_MM,
  cardOutline,
  clampPxPerMm,
  MAX_PX_PER_MM,
  MIN_PX_PER_MM,
  PX_PER_MM_STEP,
  RULER_MM,
} from './screenScale';

const DESKTOP_SHEET_QUERY = '(min-width: 48em)';
const TARGET_HEIGHT = 160;
const OUTLINE = SURFACES.selection;
const OUTLINE_INK = '#1F37B0';

type Mode = 'card' | 'ruler';

interface ScreenMatchSheetProps {
  opened: boolean;
  /** The stored value, or `null` when this device was never matched. */
  pxPerMm: number | null;
  saveLabel: string;
  onSave: (pxPerMm: number) => void;
  onClose: () => void;
}

/**
 * "Match your screen": the user makes an outline as wide as a bank card (or a line 50 mm long)
 * so the app learns how many CSS pixels a real millimetre is on this screen. Bottom sheet on
 * phones, dialog on larger screens.
 */
export function ScreenMatchSheet({ opened, onClose, ...body }: ScreenMatchSheetProps) {
  const desktop = useMediaQuery(DESKTOP_SHEET_QUERY);
  if (desktop) {
    return (
      <Modal opened={opened} onClose={onClose} title="Match your screen" size="lg" centered>
        <MatchBody {...body} />
      </Modal>
    );
  }
  return (
    <Drawer
      opened={opened}
      onClose={onClose}
      position="bottom"
      size="auto"
      title="Match your screen"
      radius="22px 22px 0 0"
      closeButtonProps={{ 'aria-label': 'Close' }}
      // A bottom sheet as tall as its content, not the whole screen.
      styles={{ content: { height: 'auto', flex: 'none', width: '100%' } }}
    >
      <MatchBody {...body} />
    </Drawer>
  );
}

function MatchBody({
  pxPerMm: stored,
  saveLabel,
  onSave,
}: Omit<ScreenMatchSheetProps, 'opened' | 'onClose'>) {
  const [mode, setMode] = useState<Mode>('card');
  const [pxPerMm, setPxPerMm] = useState(() => clampPxPerMm(stored ?? ASSUMED_PX_PER_MM));
  const { ref, width: available } = useElementSize();
  const change = (next: number) => {
    setPxPerMm(clampPxPerMm(next));
  };

  return (
    <Stack gap="md">
      <SegmentedControl
        fullWidth
        aria-label="Measure with"
        data={[
          { value: 'card', label: 'Bank card' },
          { value: 'ruler', label: 'Ruler' },
        ]}
        value={mode}
        onChange={(value) => {
          setMode(value === 'ruler' ? 'ruler' : 'card');
        }}
      />
      <Text fz="sm">
        {mode === 'card'
          ? 'Hold any bank or ID card against the screen. Make the blue outline exactly as wide as the card.'
          : `Measure the blue line with a ruler. Make it exactly ${String(RULER_MM)} mm long.`}
      </Text>
      <Box
        ref={ref}
        style={{
          height: TARGET_HEIGHT,
          background: SURFACES.workspace,
          borderRadius: 12,
          overflow: 'hidden',
          display: 'flex',
          justifyContent: 'center',
        }}
      >
        {available > 0 &&
          (mode === 'card' ? (
            <CardOutline pxPerMm={pxPerMm} available={available} />
          ) : (
            <RulerLine pxPerMm={pxPerMm} />
          ))}
      </Box>
      <Group gap="xs" wrap="nowrap">
        <ActionIcon
          variant="default"
          size={44}
          radius={12}
          aria-label="Smaller"
          onClick={() => {
            change(pxPerMm - PX_PER_MM_STEP);
          }}
        >
          <IconMinus size={18} />
        </ActionIcon>
        <Slider
          style={{ flex: 1 }}
          min={MIN_PX_PER_MM}
          max={MAX_PX_PER_MM}
          step={PX_PER_MM_STEP}
          value={pxPerMm}
          onChange={change}
          label={null}
          color="cobalt"
          thumbLabel="Size on screen"
        />
        <ActionIcon
          variant="default"
          size={44}
          radius={12}
          aria-label="Larger"
          onClick={() => {
            change(pxPerMm + PX_PER_MM_STEP);
          }}
        >
          <IconPlus size={18} />
        </ActionIcon>
      </Group>
      <Text ff="monospace" fz={12} c="dimmed" ta="center" aria-live="polite">
        {pxPerMm.toFixed(2)} px per mm
      </Text>
      <Button
        size="md"
        onClick={() => {
          onSave(pxPerMm);
        }}
      >
        {saveLabel}
      </Button>
      <Text fz="xs" c="dimmed">
        Saved for this device only. Do it again if you change the display scaling or the browser
        zoom.
      </Text>
    </Stack>
  );
}

/** The card's outline; upright (short edge across) when the screen is narrower than a card. */
function CardOutline({ pxPerMm, available }: { pxPerMm: number; available: number }) {
  const outline = cardOutline(pxPerMm, available - 16);
  return (
    <div
      data-testid="card-outline"
      style={{
        alignSelf: outline.height <= TARGET_HEIGHT ? 'center' : 'flex-start',
        flexShrink: 0,
        width: outline.width,
        height: outline.height,
        boxSizing: 'border-box',
        border: `2px dashed ${OUTLINE}`,
        borderRadius: 3.18 * pxPerMm,
        background: 'rgba(45,75,224,0.06)',
        padding: '6px 8px',
        fontFamily: 'var(--mantine-font-family-monospace)',
        fontSize: 10,
        color: OUTLINE_INK,
      }}
    >
      {String(outline.widthMm)} mm
    </div>
  );
}

/** A line `RULER_MM` long with a tick every millimetre, longer ones every 5 and 10. */
function RulerLine({ pxPerMm }: { pxPerMm: number }) {
  const length = RULER_MM * pxPerMm;
  const ticks = Array.from({ length: RULER_MM + 1 }, (_, mm) => mm);
  return (
    <svg
      data-testid="ruler-line"
      width={length + 24}
      height={56}
      style={{ alignSelf: 'center', flexShrink: 0 }}
      aria-hidden
    >
      <g transform="translate(12 0)">
        <line x1={0} x2={length} y1={44} y2={44} stroke={OUTLINE} strokeWidth={2} />
        {ticks.map((mm) => {
          const tall = mm % 10 === 0 ? 14 : mm % 5 === 0 ? 9 : 5;
          return (
            <line
              key={mm}
              x1={mm * pxPerMm}
              x2={mm * pxPerMm}
              y1={44 - tall}
              y2={44}
              stroke={OUTLINE_INK}
              strokeWidth={1}
            />
          );
        })}
        {ticks
          .filter((mm) => mm % 10 === 0)
          .map((mm) => (
            <text
              key={mm}
              x={mm * pxPerMm}
              y={22}
              textAnchor="middle"
              fontSize={10}
              fontFamily="IBM Plex Mono, monospace"
              fill={OUTLINE_INK}
            >
              {mm}
            </text>
          ))}
      </g>
    </svg>
  );
}
