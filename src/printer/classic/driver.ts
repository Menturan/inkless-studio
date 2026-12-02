import { SERVICE_UUID, SERVICE_UUID_ALT } from '../gatt';
import type { PrinterCapabilities, PrinterDriver, Transport } from '../types';
import { PRINT_WIDTH } from './constants';
import { ClassicPrinter } from './printer';
import { probeClassic } from './probe';

const capabilities: PrinterCapabilities = {
  widthDots: PRINT_WIDTH,
  dotsPerMm: 8,
  modes: ['1bpp'],
  darknessLevels: 5,
  canFeed: true,
  canRetract: false,
  reportsBattery: false,
  reportsTemperature: false,
  labelMode: false,
};

export const classicDriver: PrinterDriver = {
  id: 'classic',
  displayName: 'Cat printer',
  capabilities,
  bluetoothServices: [SERVICE_UUID, SERVICE_UUID_ALT],
  // The registry's known-name lists cover these printers.
  bluetoothNamePrefixes: [],
  requiredCharacteristics: ['ae01', 'ae02'],
  probe: probeClassic,
  connect: async (transport: Transport) => {
    const printer = new ClassicPrinter(transport, capabilities);
    await printer.connect();
    return printer;
  },
};
