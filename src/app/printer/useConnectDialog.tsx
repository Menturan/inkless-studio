import { useDisclosure } from '@mantine/hooks';
import type { ReactElement } from 'react';
import { ConnectDialog } from './ConnectDialog';

/** `open` shows the connect dialog; render `element` once anywhere in the screen. */
export function useConnectDialog(): { open: () => void; element: ReactElement } {
  const [opened, { open, close }] = useDisclosure(false);
  return { open, element: <ConnectDialog opened={opened} onClose={close} /> };
}
