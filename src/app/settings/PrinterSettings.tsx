import { Alert, Anchor, Button, Group, Stack, Text } from '@mantine/core';
import { IconTestPipe } from '@tabler/icons-react';
import { WebBluetoothTransport } from '../../printer';
import { SURFACES } from '../../theme';
import { ExperimentalBadge } from '../printer/ExperimentalBadge';
import { printerReportUrl } from '../printer/printerReport';
import { usePrinterStore } from '../printer/printerStore';
import { useConnectDialog } from '../printer/useConnectDialog';
import { friendlyPrinterError } from '../errors/friendlyPrinterError';
import { SettingsSection } from './SettingsSection';

/** Printer section: status, connect or disconnect, and the demo printer. */
export function PrinterSettings() {
  const connection = usePrinterStore((store) => store.connection);
  const status = usePrinterStore((store) => store.status);
  const state = usePrinterStore((store) => store.state);
  const error = usePrinterStore((store) => store.error);
  const disconnect = usePrinterStore((store) => store.disconnect);
  const connectDemo = usePrinterStore((store) => store.connectDemo);
  const dialog = useConnectDialog();

  const details = [
    status?.batteryPercent == null ? null : `Battery ${String(status.batteryPercent)}%`,
    status?.temperatureC == null ? null : `${String(status.temperatureC)} °C`,
  ].filter((part) => part !== null);

  return (
    <SettingsSection title="Printer">
      {connection === null ? (
        <>
          <Text size="sm" c={SURFACES.muted}>
            {state === 'connecting' ? 'Connecting…' : 'No printer connected.'}
          </Text>
          {!WebBluetoothTransport.isSupported() && (
            <Alert color="gray" role="status">
              Printing needs Chrome or Edge on Android or a computer.
            </Alert>
          )}
          {error !== null && (
            <Alert color="red" role="alert">
              {error}
            </Alert>
          )}
          <Group gap="sm">
            <Button loading={state === 'connecting'} onClick={dialog.open}>
              Connect printer
            </Button>
            <Button
              variant="default"
              leftSection={<IconTestPipe size={16} />}
              disabled={state === 'connecting'}
              onClick={() => void connectDemo()}
            >
              Demo printer (no hardware)
            </Button>
          </Group>
        </>
      ) : (
        <Stack gap="sm">
          <div>
            <Text fw={600}>
              {connection.name ?? 'Printer'} connected
              {connection.experimental && <ExperimentalBadge />}
            </Text>
            {details.length > 0 && (
              <Text size="sm" ff="monospace" c={SURFACES.muted}>
                {details.join(' · ')}
              </Text>
            )}
            {status?.fault != null && (
              <Text size="sm" c="red.8">
                {friendlyPrinterError(status.fault)}
              </Text>
            )}
          </div>
          {connection.experimental && (
            <Alert color="yellow" role="status">
              This printer hasn&apos;t been tested with Inkless Studio yet. If a print comes out
              wrong,{' '}
              <Anchor
                inherit
                href={printerReportUrl(connection.name)}
                target="_blank"
                rel="noopener"
              >
                tell us how it went
              </Anchor>{' '}
              so it can be fixed.
            </Alert>
          )}
          <div>
            <Button variant="default" onClick={() => void disconnect()}>
              Disconnect
            </Button>
          </div>
        </Stack>
      )}
      {dialog.element}
    </SettingsSection>
  );
}
