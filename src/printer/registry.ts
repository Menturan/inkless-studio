import { classicDriver } from './classic/driver';
import { KNOWN_EXACT_NAMES, KNOWN_NAME_PREFIXES } from './knownNames';
import { mxw01Driver } from './mxw01/driver';
import { SimulatedTransport, type SimulatedTransportOptions } from './transport/simulated';
import { WebBluetoothTransport } from './transport/web-bluetooth';
import { PrinterError, type PrinterConnection, type PrinterDriver, type Transport } from './types';
import { isUnsupportedModel } from './unsupportedModels';

/**
 * In probing order: the verified MXW01 first. The classic driver needs no AE03, so a device that
 * fails the MXW01 probe still gets asked in the classic protocol.
 */
export const PRINTER_DRIVERS: readonly PrinterDriver[] = [mxw01Driver, classicDriver];

/** Every GATT service any known printer offers, for the browser's device chooser. */
export function allBluetoothServices(): string[] {
  return [...new Set(PRINTER_DRIVERS.flatMap((driver) => driver.bluetoothServices))];
}

/**
 * Device chooser filters: a device shows up if its advertised name starts with a known prefix,
 * equals a known name, or it advertises a known service. Chrome treats the filters as
 * alternatives (OR).
 */
export function bluetoothScanFilters(): BluetoothLEScanFilter[] {
  const prefixes = [
    ...new Set([
      ...PRINTER_DRIVERS.flatMap((driver) => driver.bluetoothNamePrefixes),
      ...KNOWN_NAME_PREFIXES,
    ]),
  ];
  return [
    ...prefixes.map((namePrefix) => ({ namePrefix })),
    ...KNOWN_EXACT_NAMES.map((name) => ({ name })),
    ...allBluetoothServices().map((service) => ({ services: [service] })),
  ];
}

/**
 * The driver that speaks this connected device's protocol, if any. Each driver whose required
 * characteristics are present asks the device in its own protocol; the first answer wins.
 */
export async function detectDriver(
  transport: Transport,
  drivers: readonly PrinterDriver[] = PRINTER_DRIVERS,
): Promise<PrinterDriver | null> {
  for (const driver of drivers) {
    const available = driver.requiredCharacteristics.every((characteristic) =>
      transport.characteristics.includes(characteristic),
    );
    if (available && (await driver.probe(transport))) return driver;
  }
  return null;
}

/** Ask the user to pick a Bluetooth printer, then connect with the matching driver. */
export async function connectBluetoothPrinter(): Promise<PrinterConnection> {
  const transport = await WebBluetoothTransport.request(
    bluetoothScanFilters(),
    allBluetoothServices(),
  );
  try {
    if (isUnsupportedModel(transport.name)) {
      throw new PrinterError('This printer model is not supported', 'unsupported');
    }
    await transport.connect();
    const driver = await detectDriver(transport);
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
