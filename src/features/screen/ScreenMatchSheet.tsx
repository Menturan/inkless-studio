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
/** The least height of the phone target, small enough that the sheet never scrolls on a 320 × 568 screen. */
const PHONE_TARGET_MIN_HEIGHT = 120;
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
 * so the app learns how many CSS pixels a real millimetre is on this screen. Full-height sheet
 * on phones (the target sits at the bottom, where a held card does not cover the controls),
 * dialog on larger screens.
 */
export function ScreenMatchSheet({ opened, onClose, ...body }: ScreenMatchSheetProps) {
  const desktop = useMediaQuery(DESKTOP_SHEET_QUERY);
  if (desktop) {
    return (
      <Modal opened={opened} onClose={onClose} title="Match your screen" size="lg" centered>
        <MatchBody {...body} phone={false} />
      </Modal>
    );
  }
  return (
    <Drawer
      opened={opened}
      onClose={onClose}
      position="bottom"
      size="100%"
      title="Match your screen"
      radius="22px 22px 0 0"
      closeButtonProps={{ 'aria-label': 'Close' }}
      styles={{
        content: { display: 'flex', flexDirection: 'column' },
        body: { flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0, paddingBottom: 0 },
      }}
    >
      <MatchBody {...body} phone />
    </Drawer>
  );
}

interface MatchBodyProps extends Omit<ScreenMatchSheetProps, 'opened' | 'onClose'> {
  phone: boolean;
}

function MatchBody({ pxPerMm: stored, saveLabel, onSave, phone }: MatchBodyProps) {
  const [mode, setMode] = useState<Mode>('card');
  const [pxPerMm, setPxPerMm] = useState(() => clampPxPerMm(stored ?? ASSUMED_PX_PER_MM));
  const change = (next: number) => {
    setPxPerMm(clampPxPerMm(next));
  };

  const modeSwitch = (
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
  );
  const instruction = (
    <Text fz="sm">
      {mode === 'card'
        ? phone
          ? 'Hold a bank or ID card against the bottom of the screen, its top edge on the top of the blue outline. Make the outline exactly as wide as the card.'
          : 'Hold any bank or ID card against the screen. Make the blue outline exactly as wide as the card.'
        : phone
          ? `Lay a ruler along the blue line at the bottom. Make it exactly ${String(RULER_MM)} mm long.`
          : `Measure the blue line with a ruler. Make it exactly ${String(RULER_MM)} mm long.`}
    </Text>
  );
  const target = <Target phone={phone} mode={mode} pxPerMm={pxPerMm} />;
  const controls = (
    <>
      <SizeControls pxPerMm={pxPerMm} onChange={change} />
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
    </>
  );

  if (phone) {
    return (
      <Stack gap="md" style={{ flex: 1, minHeight: 0 }}>
        {/* Only the target gives up height; the controls keep their size. */}
        <Stack gap="md" style={{ flexShrink: 0 }}>
          {modeSwitch}
          {instruction}
          {controls}
        </Stack>
        {target}
      </Stack>
    );
  }
  return (
    <Stack gap="md">
      {modeSwitch}
      {instruction}
      {target}
      {controls}
    </Stack>
  );
}

/** The slider with its − and + buttons. */
function SizeControls({
  pxPerMm,
  onChange,
}: {
  pxPerMm: number;
  onChange: (pxPerMm: number) => void;
}) {
  return (
    <Group gap="xs" wrap="nowrap">
      <ActionIcon
        variant="default"
        size={44}
        radius={12}
        aria-label="Smaller"
        onClick={() => {
          onChange(pxPerMm - PX_PER_MM_STEP);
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
        onChange={onChange}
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
          onChange(pxPerMm + PX_PER_MM_STEP);
        }}
      >
        <IconPlus size={18} />
      </ActionIcon>
    </Group>
  );
}

/**
 * The area the card outline or ruler line is drawn in. On a phone it fills the rest of the
 * sheet, with the outline hanging from its top edge and running off the screen.
 */
function Target({ phone, mode, pxPerMm }: { phone: boolean; mode: Mode; pxPerMm: number }) {
  const { ref, width: available } = useElementSize();
  return (
    <Box
      ref={ref}
      style={{
        ...(phone
          ? { flex: 1, minHeight: PHONE_TARGET_MIN_HEIGHT, borderRadius: '12px 12px 0 0' }
          : { height: TARGET_HEIGHT, borderRadius: 12 }),
        background: SURFACES.workspace,
        overflow: 'hidden',
        display: 'flex',
        justifyContent: 'center',
      }}
    >
      {available > 0 &&
        (mode === 'card' ? (
          <CardOutline pxPerMm={pxPerMm} available={available} phone={phone} />
        ) : (
          <RulerLine pxPerMm={pxPerMm} />
        ))}
    </Box>
  );
}

/** The card's outline; upright (short edge across) when the screen is narrower than a card. */
function CardOutline({
  pxPerMm,
  available,
  phone,
}: {
  pxPerMm: number;
  available: number;
  phone: boolean;
}) {
  const outline = cardOutline(pxPerMm, available - 16);
  return (
    <div
      data-testid="card-outline"
      style={{
        alignSelf: phone || outline.height > TARGET_HEIGHT ? 'flex-start' : 'center',
        // On a phone the outline hangs from the top and the target clips its bottom edge.
        ...(phone ? { marginTop: 24, borderBottom: 'none' } : {}),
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
