import { create } from 'zustand';
import {
  connectBluetoothPrinter,
  connectSimulatedPrinter,
  type PrinterConnection,
  type PrinterStatus,
} from '../../printer';
import { friendlyPrinterError, toPrinterFailure } from '../errors/friendlyPrinterError';
import { updateSettings } from '../../storage';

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
        error: friendlyPrinterError(toPrinterFailure(error)),
      });
    }
  }

  return {
    connection: null,
    status: null,
    state: 'idle',
    error: null,

    connectBluetooth: () => connectWith(connectBluetoothPrinter),
    connectDemo: () => connectWith(() => connectSimulatedPrinter()),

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
      set({ connection: null, status: null, state: 'idle', error: null });
      await connection?.disconnect();
    },
  };
});
