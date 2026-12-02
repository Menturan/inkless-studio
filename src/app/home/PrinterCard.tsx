import { Box, Text, UnstyledButton } from '@mantine/core';
import { IconChevronRight } from '@tabler/icons-react';
import { useNavigate } from 'react-router';
import { SURFACES } from '../../theme';
import { useRolls } from '../media/useRolls';
import { ExperimentalBadge } from '../printer/ExperimentalBadge';
import { usePrinterStore } from '../printer/printerStore';
import { useConnectDialog } from '../printer/useConnectDialog';
import { ROUTES } from '../routes';
import { CARD_STYLE } from '../ui/styles';
import { useSettings } from '../../storage';

/** Printer state on Home: model, battery, temperature and the current roll, or "Connect printer". */
export function PrinterCard() {
  const navigate = useNavigate();
  const connection = usePrinterStore((store) => store.connection);
  const status = usePrinterStore((store) => store.status);
  const state = usePrinterStore((store) => store.state);
  const error = usePrinterStore((store) => store.error);
  const settings = useSettings();
  const rolls = useRolls();
  const dialog = useConnectDialog();

  const roll = rolls?.find((candidate) => candidate.id === settings?.lastMediaProfileId);
  const details = [
    status?.batteryPercent == null ? null : `Battery ${String(status.batteryPercent)}%`,
    status?.temperatureC == null ? null : `${String(status.temperatureC)} °C`,
    roll?.name ?? null,
  ].filter((part) => part !== null);

  const connected = connection !== null;
  let title = 'Connect printer';
  let subtitle: string | null = 'Print on your cat printer, or try the demo printer';
  if (connected) {
    title = `${connection.name ?? 'Printer'} connected`;
    subtitle = details.length > 0 ? details.join(' · ') : null;
  } else if (state === 'connecting') {
    title = 'Connecting…';
    subtitle = null;
  } else if (error !== null) {
    subtitle = error;
  }

  return (
    <>
      <UnstyledButton
        style={CARD_STYLE}
        onClick={() => {
          if (connected) void navigate(ROUTES.settings);
          else dialog.open();
        }}
      >
        <Box
          w={10}
          h={10}
          style={{
            borderRadius: 5,
            flexShrink: 0,
            background: connected ? SURFACES.ok : SURFACES.line,
          }}
        />
        <Box style={{ flexGrow: 1, minWidth: 0 }}>
          <Text fw={600} size="sm">
            {title}
            {connected && connection.experimental && <ExperimentalBadge />}
          </Text>
          {subtitle !== null && (
            <Text
              size="xs"
              ff="monospace"
              c={!connected && error !== null ? 'red.8' : SURFACES.muted}
            >
              {subtitle}
            </Text>
          )}
        </Box>
        <IconChevronRight size={18} color={SURFACES.muted} aria-hidden />
      </UnstyledButton>
      {dialog.element}
    </>
  );
}
