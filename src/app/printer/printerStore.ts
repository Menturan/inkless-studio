import { create } from 'zustand';
import {
  SimulatedTransport,
  connectBluetoothPrinter,
  mxw01Driver,
  type PrinterConnection,
  type PrinterStatus,
} from '../../printer';
import {
  friendlyConnectError,
  friendlyPrinterError,
  toPrinterFailure,
} from '../errors/friendlyPrinterError';
import { updateSettings } from '../../storage';

declare global {
  interface Window {
    /**
     * Test hook: the in-memory transport of the demo printer, present only while the demo printer
     * is the connected printer. It is a simulated device without any hardware access, so exposing
     * it is harmless; end-to-end tests read `printedJobs` from it to verify what was printed.
     */
    __inklessDemoPrinter?: SimulatedTransport;
  }
}

export type PrinterLinkState = 'idle' | 'connecting' | 'connected' | 'error';

export interface PrinterStore {
  connection: PrinterConnection | null;
  /** Live status of the connected printer. */
  status: PrinterStatus | null;
  state: PrinterLinkState;
  /** Friendly copy for the last failure, or null. */
  error: string | null;
  /** Opens the browser's device chooser (needs a user gesture). */
  connectBluetooth: () => Promise<void>;
  /** The in-memory demo printer, so the app can be tried without hardware. */
  connectDemo: () => Promise<void>;
  /** The user ends the connection on purpose. */
  disconnect: () => Promise<void>;
  /** Makes an already connected printer the current one (used by the connect methods). */
  adopt: (connection: PrinterConnection) => Promise<void>;
}

/** Closing the browser's device chooser is how a user says "never mind". */
function isChooserCancelled(error: unknown): boolean {
  return error instanceof Error && error.name === 'NotFoundError';
}

let releaseListeners: (() => void) | null = null;

/** The demo printer last opened, so its transport can be exposed while it is the current one. */
let demo: { connection: PrinterConnection; transport: SimulatedTransport } | null = null;

function exposeDemoPrinter(current: PrinterConnection | null): void {
  if (current !== null && demo?.connection === current) {
    window.__inklessDemoPrinter = demo.transport;
  } else {
    delete window.__inklessDemoPrinter;
  }
}

export const usePrinterStore = create<PrinterStore>()((set, get) => {
  async function connectWith(open: () => Promise<PrinterConnection>): Promise<void> {
    if (get().state === 'connecting') return;
    set({ state: 'connecting', error: null });
    try {
      await get().adopt(await open());
    } catch (error) {
      const { connection } = get();
      if (isChooserCancelled(error)) {
        set({ state: connection === null ? 'idle' : 'connected' });
        return;
      }
      set({
        state: connection === null ? 'error' : 'connected',
        error: friendlyConnectError(toPrinterFailure(error)),
      });
    }
  }

  return {
    connection: null,
    status: null,
    state: 'idle',
    error: null,

    connectBluetooth: () => connectWith(connectBluetoothPrinter),
    connectDemo: () =>
      connectWith(async () => {
        const transport = new SimulatedTransport();
        const connection = await mxw01Driver.connect(transport);
        demo = { connection, transport };
        return connection;
      }),

    adopt: async (connection) => {
      const previous = get().connection;
      releaseListeners?.();
      if (previous !== null && previous !== connection) {
        set({ connection: null });
        await previous.disconnect();
      }
      const stopStatus = connection.on('status', (status) => {
        set({ status });
      });
      const stopDisconnect = connection.on('disconnect', () => {
        if (get().connection !== connection) return;
        releaseListeners?.();
        releaseListeners = null;
        exposeDemoPrinter(null);
        set({
          connection: null,
          status: null,
          state: 'error',
          error: friendlyPrinterError('disconnected'),
        });
      });
      releaseListeners = () => {
        stopStatus();
        stopDisconnect();
      };
      set({ connection, status: connection.status, state: 'connected', error: null });
      exposeDemoPrinter(connection);
      try {
        await updateSettings({ printerDriverId: connection.driverId });
      } catch (error) {
        // Remembering the model is a convenience; the printer works without it.
        console.error(error);
      }
    },

    disconnect: async () => {
      const { connection } = get();
      releaseListeners?.();
      releaseListeners = null;
      exposeDemoPrinter(null);
      set({ connection: null, status: null, state: 'idle', error: null });
      await connection?.disconnect();
    },
  };
});
