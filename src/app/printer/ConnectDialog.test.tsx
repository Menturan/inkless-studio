import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { renderScreen, setUpScreenTest } from '../testUtils';
import { ConnectDialog } from './ConnectDialog';
import { usePrinterStore } from './printerStore';

setUpScreenTest();

afterEach(() => {
  Reflect.deleteProperty(navigator, 'bluetooth');
});

beforeEach(async () => {
  await usePrinterStore.getState().disconnect();
});

function Harness() {
  const [opened, setOpened] = useState(true);
  return (
    <ConnectDialog
      opened={opened}
      onClose={() => {
        setOpened(false);
      }}
    />
  );
}

describe('ConnectDialog', () => {
  it('explains that printing needs Chrome or Edge, but still offers the demo printer', async () => {
    renderScreen(<Harness />);
    expect(await screen.findByText(/Printing needs Chrome or Edge/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Search for printers/ })).toBeDisabled();
    expect(screen.getByRole('button', { name: /Demo printer \(no hardware\)/ })).toBeEnabled();
  });

  it('enables the search where Web Bluetooth exists', async () => {
    Object.defineProperty(navigator, 'bluetooth', { value: {}, configurable: true });
    renderScreen(<Harness />);
    expect(await screen.findByRole('button', { name: /Search for printers/ })).toBeEnabled();
    expect(screen.queryByText(/Printing needs Chrome or Edge/)).not.toBeInTheDocument();
  });

  it('connects the demo printer and closes', async () => {
    renderScreen(<Harness />);
    await userEvent.click(await screen.findByRole('button', { name: /Demo printer/ }));
    await waitFor(() => {
      expect(usePrinterStore.getState().state).toBe('connected');
    });
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
  });

  it('shows the last failure in friendly words and stays open', async () => {
    usePrinterStore.setState({ state: 'error', error: "This printer isn't supported yet." });
    renderScreen(<Harness />);
    expect(await screen.findByRole('alert')).toHaveTextContent("This printer isn't supported yet.");
  });
});
