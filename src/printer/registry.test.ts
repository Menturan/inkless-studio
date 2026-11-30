import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { settle, useFullFakeTimers } from './mxw01/testTimers';
import {
  PRINTER_DRIVERS,
  allBluetoothServices,
  bluetoothScanFilters,
  connectSimulatedPrinter,
  detectDriver,
} from './registry';

beforeEach(useFullFakeTimers);
afterEach(() => {
  vi.useRealTimers();
});

describe('registry', () => {
  it('detects the MXW01 by its data characteristic', () => {
    expect(detectDriver(['ae01', 'ae02', 'ae03'])?.id).toBe('mxw01');
  });

  it('detects nothing without a known characteristic', () => {
    expect(detectDriver([])).toBeNull();
    expect(detectDriver(['ff01'])).toBeNull();
  });

  it('requests the services of every driver once', () => {
    expect(PRINTER_DRIVERS).toHaveLength(1);
    expect(allBluetoothServices()).toEqual([
      '0000ae30-0000-1000-8000-00805f9b34fb',
      '0000af30-0000-1000-8000-00805f9b34fb',
    ]);
  });

  it('finds printers by name as well as by service', () => {
    // The MXW01 advertises its name but not its service, so a name filter must be present.
    expect(bluetoothScanFilters()).toEqual([
      { namePrefix: 'MXW' },
      { services: ['0000ae30-0000-1000-8000-00805f9b34fb'] },
      { services: ['0000af30-0000-1000-8000-00805f9b34fb'] },
    ]);
  });

  it('connects the simulated printer', async () => {
    const printer = await settle(connectSimulatedPrinter({ name: 'Demo' }));
    expect(printer.driverId).toBe('mxw01');
    expect(printer.name).toBe('Demo');
  });
});
