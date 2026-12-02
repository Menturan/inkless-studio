import {
  Alert,
  Anchor,
  Box,
  Button,
  Group,
  Loader,
  Progress,
  SegmentedControl,
  Stack,
  Text,
  UnstyledButton,
} from '@mantine/core';
import { IconAdjustments, IconPrinter } from '@tabler/icons-react';
import { Link } from 'react-router';
import type { PrintMode } from '../../raster/types';
import { SURFACES } from '../../theme';
import { INK } from '../ui/styles';
import { DARKNESS_STEPS, DARKNESS_SWATCHES, darknessLabel } from './darknessLabel';
import styles from './PrintSheet.module.css';

const LABEL_STYLE = { letterSpacing: '0.06em' } as const;
const MODES: { value: PrintMode; label: string }[] = [
  { value: '1bpp', label: '1-bit' },
  { value: '4bpp', label: 'Grey' },
];

export interface PrintSheetProps {
  /** "MXW01 · 82% · 31 °C", or null when no printer is connected. */
  printerSummary: string | null;
  rollName: string;
  rollDetail: string;
  rollWarning: string | null;
  onChangeRoll: () => void;
  calibrateTo: string;
  copies: number;
  maxCopies: number;
  onCopies: (copies: number) => void;
  mode: PrintMode;
  /** The modes the printer offers; with only one, the mode is shown as a fixed value. */
  modes: readonly PrintMode[];
  onMode: (mode: PrintMode) => void;
  darkness: number;
  onDarkness: (darkness: number) => void;
  printLabel: string;
  /** The job is rendered and ready to send. */
  ready: boolean;
  /** 0 … 1 while printing, otherwise null. */
  progress: number | null;
  error: string | null;
  onPrint: () => void;
  onCancel: () => void;
}

function modeLabel(mode: PrintMode): string {
  return MODES.find((candidate) => candidate.value === mode)?.label ?? mode;
}

function FieldLabel({ children }: { children: string }) {
  return (
    <Text fz={11} fw={600} c={SURFACES.muted} style={LABEL_STYLE}>
      {children}
    </Text>
  );
}

/** The print settings and the Print button (a bottom sheet on phones, a side panel on desktop). */
export function PrintSheet(props: PrintSheetProps) {
  const printing = props.progress !== null;
  const offered = MODES.filter((candidate) => props.modes.includes(candidate.value));
  return (
    <Box component="section" aria-label="Print settings" className={styles.sheet}>
      <Stack gap={14}>
        <Box
          hiddenFrom="md"
          w={36}
          h={4}
          bg="#D5D1C8"
          style={{ borderRadius: 2, alignSelf: 'center' }}
        />
        <Group justify="space-between">
          <Text component="h2" m={0} fz={22} fw={700} ff="heading">
            Print
          </Text>
          <Group gap={6} fz={12} ff="monospace" c="ink.8" wrap="nowrap">
            <Box
              w={8}
              h={8}
              style={{
                borderRadius: 4,
                background: props.printerSummary === null ? SURFACES.line : SURFACES.ok,
              }}
            />
            {props.printerSummary ?? 'No printer'}
          </Group>
        </Group>

        <UnstyledButton
          onClick={props.onChangeRoll}
          disabled={printing}
          aria-label={`Roll: ${props.rollName}. Change`}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            minHeight: 56,
            padding: '8px 12px',
            border: `1px solid ${SURFACES.line}`,
            borderRadius: 14,
            textAlign: 'left',
          }}
        >
          <Stack gap={0} style={{ flexGrow: 1, minWidth: 0 }}>
            <Text fw={600} fz={15} truncate>
              {props.rollName}
            </Text>
            <Text fz={12} c={SURFACES.muted}>
              {props.rollDetail}
            </Text>
          </Stack>
          <Text fz={13} fw={600} c={SURFACES.selection}>
            Change
          </Text>
        </UnstyledButton>

        {props.rollWarning !== null && (
          <Alert color="yellow" p="xs" role="status">
            {props.rollWarning}
          </Alert>
        )}

        <Group gap={12} align="flex-start" grow>
          <Stack gap={6}>
            <FieldLabel>COPIES</FieldLabel>
            <Group
              gap={0}
              wrap="nowrap"
              h={46}
              style={{ border: `1px solid ${SURFACES.line}`, borderRadius: 12 }}
            >
              <Button
                variant="subtle"
                color="ink.9"
                w={46}
                h={44}
                p={0}
                fz={20}
                aria-label="Fewer copies"
                disabled={printing || props.copies <= 1}
                onClick={() => {
                  props.onCopies(props.copies - 1);
                }}
              >
                −
              </Button>
              <Text
                ta="center"
                ff="monospace"
                fz={17}
                fw={500}
                style={{ flexGrow: 1 }}
                aria-live="polite"
                aria-label="Copies"
              >
                {props.copies}
              </Text>
              <Button
                variant="subtle"
                color="ink.9"
                w={46}
                h={44}
                p={0}
                fz={20}
                aria-label="More copies"
                disabled={printing || props.copies >= props.maxCopies}
                onClick={() => {
                  props.onCopies(props.copies + 1);
                }}
              >
                +
              </Button>
            </Group>
          </Stack>
          <Stack gap={6}>
            <FieldLabel>MODE</FieldLabel>
            {offered.length > 1 ? (
              <SegmentedControl
                aria-label="Mode"
                fullWidth
                size="md"
                disabled={printing}
                data={offered}
                value={props.mode}
                onChange={(value) => {
                  const next = offered.find((candidate) => candidate.value === value);
                  if (next !== undefined) props.onMode(next.value);
                }}
                styles={{ root: { height: 46 } }}
              />
            ) : (
              <Text
                aria-label="Mode"
                h={46}
                fz={15}
                fw={500}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  border: `1px solid ${SURFACES.line}`,
                  borderRadius: 12,
                }}
              >
                {modeLabel(props.mode)}
              </Text>
            )}
          </Stack>
        </Group>
        {offered.length === 1 && props.mode === '1bpp' && (
          <Text fz={12} c={SURFACES.muted} mt={-6}>
            This printer prints black dots only, so there is no grey mode.
          </Text>
        )}

        <Stack gap={6}>
          <Group justify="space-between">
            <FieldLabel>DARKNESS</FieldLabel>
            <Text fz={11} fw={600} c={SURFACES.muted}>
              {darknessLabel(props.darkness)}
            </Text>
          </Group>
          <Group gap={6} grow role="group" aria-label="Darkness">
            {DARKNESS_STEPS.map((step, index) => {
              const selected = step === props.darkness;
              return (
                <UnstyledButton
                  key={step}
                  aria-label={`Darkness ${String(step)}, ${darknessLabel(step)}`}
                  aria-pressed={selected}
                  disabled={printing}
                  onClick={() => {
                    props.onDarkness(step);
                  }}
                  style={{
                    height: 44,
                    display: 'grid',
                    placeItems: 'center',
                    borderRadius: 10,
                    border: `${selected ? '2' : '1'}px solid ${selected ? INK : SURFACES.line}`,
                  }}
                >
                  <Box
                    w={18}
                    h={18}
                    style={{ borderRadius: 9, background: DARKNESS_SWATCHES[index] }}
                  />
                </UnstyledButton>
              );
            })}
          </Group>
        </Stack>

        <Anchor
          component={Link}
          to={props.calibrateTo}
          fz={13}
          fw={500}
          underline="never"
          style={{ display: 'flex', alignItems: 'center', gap: 6, minHeight: 44 }}
        >
          <IconAdjustments size={16} aria-hidden />
          Stickers drifting? Calibrate this roll
        </Anchor>

        {props.error !== null && (
          <Alert color="red" role="alert">
            {props.error}
          </Alert>
        )}

        {printing ? (
          <Stack gap={8}>
            <Progress
              value={Math.round((props.progress ?? 0) * 100)}
              color="ink.9"
              size="lg"
              aria-label="Printing progress"
            />
            <Button variant="default" size="md" h={48} onClick={props.onCancel}>
              Cancel
            </Button>
          </Stack>
        ) : (
          <Button
            size="lg"
            h={56}
            radius={16}
            fz={16}
            color="ink.9"
            c={SURFACES.paper}
            disabled={!props.ready}
            leftSection={
              props.ready ? <IconPrinter size={20} /> : <Loader size={18} color="white" />
            }
            onClick={props.onPrint}
          >
            {props.printLabel}
          </Button>
        )}
      </Stack>
    </Box>
  );
}
