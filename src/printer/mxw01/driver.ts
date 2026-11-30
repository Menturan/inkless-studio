import type { PrinterCapabilities, PrinterDriver, Transport } from '../types';
import { connectMXW01 } from './connection';
import { PRINT_WIDTH, SERVICE_UUID, SERVICE_UUID_ALT } from './constants';

const capabilities: PrinterCapabilities = {
  widthDots: PRINT_WIDTH,
  dotsPerMm: 8,
  modes: ['1bpp', '4bpp'],
  darknessLevels: 5,
  canFeed: true,
  canRetract: true,
  reportsBattery: true,
  reportsTemperature: true,
  // Experimental: the A9 label mode byte is untested on real hardware.
  labelMode: true,
};

export const mxw01Driver: PrinterDriver = {
  id: 'mxw01',
  displayName: 'MXW01',
  capabilities,
  bluetoothServices: [SERVICE_UUID, SERVICE_UUID_ALT],
  matches: (characteristics) => characteristics.includes('ae03'),
  connect: (transport: Transport) => connectMXW01(transport, capabilities),
};
