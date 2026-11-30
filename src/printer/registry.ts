import { mxw01Driver } from './mxw01/driver';
import { SimulatedTransport, type SimulatedTransportOptions } from './transport/simulated';
import { WebBluetoothTransport } from './transport/web-bluetooth';
import { PrinterError, type PrinterConnection, type PrinterDriver } from './types';

export const PRINTER_DRIVERS: readonly PrinterDriver[] = [mxw01Driver];

/** Every GATT service any known printer offers, for the browser's device chooser. */
export function allBluetoothServices(): string[] {
  return [...new Set(PRINTER_DRIVERS.flatMap((driver) => driver.bluetoothServices))];
}

/**
 * Device chooser filters: a device shows up if its advertised name starts with a known prefix
 * or it advertises a known service. Chrome treats the filters as alternatives (OR).
 */
export function bluetoothScanFilters(): BluetoothLEScanFilter[] {
  const prefixes = [...new Set(PRINTER_DRIVERS.flatMap((driver) => driver.bluetoothNamePrefixes))];
  return [
    ...prefixes.map((namePrefix) => ({ namePrefix })),
    ...allBluetoothServices().map((service) => ({ services: [service] })),
  ];
}

/** The driver whose printers expose these characteristics, if any. */
export function detectDriver(characteristics: readonly string[]): PrinterDriver | null {
  return PRINTER_DRIVERS.find((driver) => driver.matches(characteristics)) ?? null;
}

/** Ask the user to pick a Bluetooth printer, then connect with the matching driver. */
export async function connectBluetoothPrinter(): Promise<PrinterConnection> {
  const transport = await WebBluetoothTransport.request(
    bluetoothScanFilters(),
    allBluetoothServices(),
  );
  try {
    await transport.connect();
    const driver = detectDriver(transport.characteristics);
    if (!driver) throw new PrinterError('This printer model is not supported', 'unsupported');
    return await driver.connect(transport);
  } catch (error) {
    await transport.disconnect();
    throw error;
  }
}

/** Connect the in-memory demo printer. */
export function connectSimulatedPrinter(
  options?: SimulatedTransportOptions,
): Promise<PrinterConnection> {
  return mxw01Driver.connect(new SimulatedTransport(options));
}
