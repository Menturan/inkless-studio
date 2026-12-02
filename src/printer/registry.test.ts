import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { KNOWN_EXACT_NAMES, KNOWN_NAME_PREFIXES } from './knownNames';
import { settle, useFullFakeTimers } from './mxw01/testTimers';
import {
  allBluetoothServices,
  bluetoothScanFilters,
  connectSimulatedPrinter,
  detectDriver,
} from './registry';
import { SimulatedTransport } from './transport/simulated';
import { SimulatedClassicTransport } from './transport/simulatedClassic';
import { fakeTransport } from './testTransport';
import type { PrinterDriver } from './types';

beforeEach(useFullFakeTimers);
afterEach(() => {
  vi.useRealTimers();
});

function fakeDriver(id: string, required: string[], answers: boolean, calls: string[]) {
  const driver: PrinterDriver = {
    id,
    displayName: id,
    capabilities: {
      widthDots: 384,
      dotsPerMm: 8,
      modes: ['1bpp'],
      darknessLevels: 5,
      canFeed: true,
      canRetract: false,
      reportsBattery: false,
      reportsTemperature: false,
      labelMode: false,
    },
    bluetoothServices: [],
    bluetoothNamePrefixes: [],
    requiredCharacteristics: required,
    probe: () => {
      calls.push(id);
      return Promise.resolve(answers);
    },
    connect: () => Promise.reject(new Error('not used')),
  };
  return driver;
}

function transportWith(characteristics: string[]) {
  return fakeTransport({ characteristics }).transport;
}

describe('detectDriver', () => {
  it('asks the drivers in order and takes the first that gets an answer', async () => {
    const calls: string[] = [];
    const drivers = [
      fakeDriver('first', ['ae01'], false, calls),
      fakeDriver('second', ['ae01'], true, calls),
      fakeDriver('third', ['ae01'], true, calls),
    ];
    const found = await detectDriver(transportWith(['ae01', 'ae02']), drivers);
    expect(found?.id).toBe('second');
    expect(calls).toEqual(['first', 'second']);
  });

  it('never asks a driver whose characteristics are missing', async () => {
    const calls: string[] = [];
    const drivers = [
      fakeDriver('needs-data', ['ae01', 'ae03'], true, calls),
      fakeDriver('control-only', ['ae01'], true, calls),
    ];
    const found = await detectDriver(transportWith(['ae01', 'ae02']), drivers);
    expect(found?.id).toBe('control-only');
    expect(calls).toEqual(['control-only']);
  });

  it('finds nothing when no driver gets an answer', async () => {
    const calls: string[] = [];
    const found = await detectDriver(transportWith(['ae01', 'ae02', 'ae03']), [
      fakeDriver('a', ['ae01'], false, calls),
    ]);
    expect(found).toBeNull();
  });

  it('recognises a classic printer that also has AE03, after the MXW01 probe fails', async () => {
    const transport = new SimulatedClassicTransport({ name: 'MX10', withDataCharacteristic: true });
    await transport.connect();
    const found = await settle(detectDriver(transport));
    expect(found?.id).toBe('classic');
  });

  it('recognises the simulated MXW01 by its answer', async () => {
    const transport = new SimulatedTransport();
    await transport.connect();
    const found = await settle(detectDriver(transport));
    expect(found?.id).toBe('mxw01');
  });
});

describe('device chooser', () => {
  it('requests the services of every driver once', () => {
    expect(allBluetoothServices()).toEqual([
      '0000ae30-0000-1000-8000-00805f9b34fb',
      '0000af30-0000-1000-8000-00805f9b34fb',
    ]);
  });

  it('finds printers by name prefix, exact name and service, without duplicates', () => {
    const filters = bluetoothScanFilters();
    const prefixes = filters.flatMap((filter) => (filter.namePrefix ? [filter.namePrefix] : []));
    const names = filters.flatMap((filter) => (filter.name ? [filter.name] : []));
    const services = filters.flatMap((filter) => filter.services ?? []);
    expect(prefixes).toEqual(expect.arrayContaining(['MXW', ...KNOWN_NAME_PREFIXES]));
    expect(names).toEqual([...KNOWN_EXACT_NAMES]);
    expect(services).toEqual(allBluetoothServices());
    expect(new Set(prefixes).size).toBe(prefixes.length);
    expect(new Set(names).size).toBe(names.length);
  });
});

describe('connectSimulatedPrinter', () => {
  it('connects the demo printer', async () => {
    const printer = await settle(connectSimulatedPrinter({ name: 'Demo' }));
    expect(printer.driverId).toBe('mxw01');
    expect(printer.name).toBe('Demo');
  });
});
