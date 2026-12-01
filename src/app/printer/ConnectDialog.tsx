import { Alert, Button, Loader, Modal, Stack, Text } from '@mantine/core';
import { IconBluetooth, IconInfoCircle, IconTestPipe } from '@tabler/icons-react';
import { useState } from 'react';
import { WebBluetoothTransport } from '../../printer';
import { PrintHelpSheet } from './PrintHelpSheet';
import { printSupport } from './printSupport';
import { usePrinterStore } from './printerStore';

interface ConnectDialogProps {
  opened: boolean;
  onClose: () => void;
}

/** Choose how to connect: a Bluetooth printer, or the demo printer that needs no hardware. */
export function ConnectDialog({ opened, onClose }: ConnectDialogProps) {
  const state = usePrinterStore((store) => store.state);
  const error = usePrinterStore((store) => store.error);
  const connectBluetooth = usePrinterStore((store) => store.connectBluetooth);
  const connectDemo = usePrinterStore((store) => store.connectDemo);
  const supported = WebBluetoothTransport.isSupported();
  const connecting = state === 'connecting';
  const [helpOpened, setHelpOpened] = useState(false);
  const support = printSupport();

  const connect = async (action: () => Promise<void>) => {
    await action();
    if (usePrinterStore.getState().state === 'connected') onClose();
  };

  return (
    <Modal opened={opened} onClose={onClose} title="Connect a printer" centered>
      <Stack gap="md">
        {supported ? (
          <Text size="sm">
            Switch the printer on, keep it close, then choose it from the list your browser shows.
          </Text>
        ) : (
          <Alert color="gray" role="status" icon={<IconInfoCircle size={18} />}>
            {support === 'ios'
              ? "Safari can't talk to Bluetooth printers."
              : 'Printing needs Chrome or Edge on Android or a computer.'}
            {support !== 'bluetooth' && (
              <Button
                variant="subtle"
                color="ink"
                size="compact-md"
                mih={44}
                display="block"
                onClick={() => {
                  setHelpOpened(true);
                }}
              >
                {support === 'ios' ? 'How to print from iPhone' : 'How to print'}
              </Button>
            )}
          </Alert>
        )}
        {error !== null && (
          <Alert color="red" role="alert">
            {error}
          </Alert>
        )}
        <Button
          size="md"
          leftSection={
            connecting ? <Loader size={16} color="white" /> : <IconBluetooth size={18} />
          }
          disabled={!supported || connecting}
          onClick={() => void connect(connectBluetooth)}
        >
          Search for printers
        </Button>
        <Button
          size="md"
          variant="default"
          leftSection={<IconTestPipe size={18} />}
          disabled={connecting}
          onClick={() => void connect(connectDemo)}
        >
          Demo printer (no hardware)
        </Button>
      </Stack>
      {support !== 'bluetooth' && (
        <PrintHelpSheet
          opened={helpOpened}
          kind={support}
          onClose={() => {
            setHelpOpened(false);
          }}
        />
      )}
    </Modal>
  );
}
