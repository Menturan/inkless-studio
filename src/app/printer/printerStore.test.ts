import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PrinterError, SimulatedTransport, mxw01Driver } from '../../printer';
import { getSettings } from '../../storage';
import { setUpEmptyDatabase } from '../../storage/testFixtures';
import { settle, useFullFakeTimers } from '../../printer/mxw01/testTimers';
import { usePrinterStore } from './printerStore';

const connectBluetoothPrinter = vi.hoisted(() => vi.fn<() => Promise<never>>());

vi.mock('../../printer', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../printer')>()),
  connectBluetoothPrinter,
}));

setUpEmptyDatabase();

beforeEach(() => {
  useFullFakeTimers();
  usePrinterStore.setState({ connection: null, status: null, state: 'idle', error: null });
  connectBluetoothPrinter.mockReset();
});

afterEach(async () => {
  await usePrinterStore.getState().disconnect();
  vi.useRealTimers();
});

async function connectSimulated(transport = new SimulatedTransport()) {
  const connection = await settle(mxw01Driver.connect(transport));
  await settle(usePrinterStore.getState().adopt(connection));
  return { transport, connection };
}

describe('printer store', () => {
  it('connects the demo printer and remembers the driver', async () => {
    await settle(usePrinterStore.getState().connectDemo());
    const { state, connection, status, error } = usePrinterStore.getState();
    expect(state).toBe('connected');
    expect(error).toBeNull();
    expect(connection?.name).toBe('MXW01 (demo)');
    expect(status).toMatchObject({ activity: 'standby', fault: null });
    expect((await getSettings()).printerDriverId).toBe('mxw01');
  });

  it('shows "connecting" while the printer is being reached', async () => {
    const pending = usePrinterStore.getState().connectDemo();
    expect(usePrinterStore.getState().state).toBe('connecting');
    await settle(pending);
    expect(usePrinterStore.getState().state).toBe('connected');
  });

  it('follows the live status', async () => {
    const { transport, connection } = await connectSimulated(
      new SimulatedTransport({ batteryPercent: 80, temperatureC: 31 }),
    );
    expect(usePrinterStore.getState().status).toMatchObject({ batteryPercent: 80 });
    transport.setFault({ noPaper: true });
    await settle(connection.getStatus());
    expect(usePrinterStore.getState().status?.fault).toBe('no-paper');
  });

  it('turns a dropped link into a friendly error and forgets the connection', async () => {
    const { transport } = await connectSimulated();
    transport.drop();
    expect(usePrinterStore.getState()).toMatchObject({
      connection: null,
      status: null,
      state: 'error',
      error: 'The printer disconnected. Connect it again to continue.',
    });
  });

  it('disconnects on request without an error', async () => {
    const { transport } = await connectSimulated();
    await settle(usePrinterStore.getState().disconnect());
    expect(transport.connected).toBe(false);
    expect(usePrinterStore.getState()).toMatchObject({
      connection: null,
      state: 'idle',
      error: null,
    });
  });

  it('replaces the current printer when another one connects', async () => {
    const first = await connectSimulated();
    await connectSimulated();
    expect(first.transport.connected).toBe(false);
    expect(usePrinterStore.getState().state).toBe('connected');
  });

  it('maps a printer failure to friendly copy', async () => {
    connectBluetoothPrinter.mockRejectedValue(new PrinterError('no', 'unsupported'));
    await usePrinterStore.getState().connectBluetooth();
    expect(usePrinterStore.getState()).toMatchObject({
      state: 'error',
      error:
        "This printer model isn't supported. Inkless Studio works with MXW01 and similar 58 mm cat printers.",
    });
  });

  it('suggests closing other printer apps when the link never comes up', async () => {
    connectBluetoothPrinter.mockRejectedValue(new Error('GATT exploded'));
    await usePrinterStore.getState().connectBluetooth();
    expect(usePrinterStore.getState().error).toBe(
      "Couldn't talk to the printer. Close other printer apps on your phone (only one app can be connected), then try again.",
    );
  });

  it('does not treat a closed device chooser as an error', async () => {
    const cancelled = new Error('User cancelled the requestDevice() chooser.');
    cancelled.name = 'NotFoundError';
    connectBluetoothPrinter.mockRejectedValue(cancelled);
    await usePrinterStore.getState().connectBluetooth();
    expect(usePrinterStore.getState()).toMatchObject({ state: 'idle', error: null });
  });

  it('exposes the demo printer transport for tests, and only while it is connected', async () => {
    await settle(usePrinterStore.getState().connectDemo());
    expect(window.__inklessDemoPrinter).toBeInstanceOf(SimulatedTransport);
    await settle(usePrinterStore.getState().disconnect());
    expect(window.__inklessDemoPrinter).toBeUndefined();
  });

  it('does not expose a transport that is not the demo printer', async () => {
    await connectSimulated();
    expect(window.__inklessDemoPrinter).toBeUndefined();
  });
});
