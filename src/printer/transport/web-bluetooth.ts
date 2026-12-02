// Ported from mrinalghosh/thermo, packages/mxw01/src/web-bluetooth.ts (MIT License).
// Copyright (c) 2026 Mrinal Ghosh. Modifications for Inkless Studio.
// The MIT license text is reproduced in src/printer/mxw01/LICENSE-thermo.

import {
  CONTROL_CHAR_UUID,
  DATA_CHAR_UUID,
  NOTIFY_CHAR_UUID,
  SERVICE_UUID,
  SERVICE_UUID_ALT,
  shortUuid,
} from '../gatt';
import { PrinterError, type Transport } from '../types';

/** Transport over the Web Bluetooth API (Chromium browsers, HTTPS or localhost only). */
export class WebBluetoothTransport implements Transport {
  readonly device: BluetoothDevice;
  characteristics: readonly string[] = [];
  private control: BluetoothRemoteGATTCharacteristic | null = null;
  private data: BluetoothRemoteGATTCharacteristic | null = null;
  private notify: BluetoothRemoteGATTCharacteristic | null = null;
  private notifyListeners = new Set<(data: Uint8Array) => void>();
  private disconnectListeners = new Set<() => void>();
  /** Chrome rejects overlapping GATT operations, so writes are serialized. */
  private queue: Promise<unknown> = Promise.resolve();

  constructor(device: BluetoothDevice) {
    this.device = device;
    device.addEventListener('gattserverdisconnected', () => {
      this.control = this.data = this.notify = null;
      for (const listener of this.disconnectListeners) listener();
    });
  }

  static isSupported(): boolean {
    return typeof navigator !== 'undefined' && navigator.bluetooth !== undefined;
  }

  /**
   * Opens the browser's device chooser for devices matching any of `filters`, with access to
   * `services`. Must be called from a user gesture.
   */
  static async request(
    filters: readonly BluetoothLEScanFilter[],
    services: readonly string[],
  ): Promise<WebBluetoothTransport> {
    if (!navigator.bluetooth) {
      throw new PrinterError('Web Bluetooth is not available', 'unsupported');
    }
    const device = await navigator.bluetooth.requestDevice({
      filters: [...filters],
      optionalServices: [...new Set([SERVICE_UUID, SERVICE_UUID_ALT, ...services])],
    });
    return new WebBluetoothTransport(device);
  }

  get name(): string | undefined {
    return this.device.name;
  }

  get connected(): boolean {
    return this.device.gatt?.connected === true && this.control !== null;
  }

  /** Connects and discovers the characteristics; a no-op when already connected. */
  async connect(): Promise<void> {
    if (this.connected) return;
    const gatt = this.device.gatt;
    if (!gatt) throw new PrinterError('Device has no GATT server', 'unsupported');
    const server = await gatt.connect();
    // Some hosts (notably macOS) expose the service under 0xAF30 instead of 0xAE30.
    const service = await server
      .getPrimaryService(SERVICE_UUID)
      .catch(() => server.getPrimaryService(SERVICE_UUID_ALT));
    const found = await service.getCharacteristics();
    this.characteristics = found.map((characteristic) => shortUuid(characteristic.uuid));
    this.control = await service.getCharacteristic(CONTROL_CHAR_UUID);
    this.notify = await service.getCharacteristic(NOTIFY_CHAR_UUID);
    // Only some printers have a bulk data channel (the MXW01 does, classic printers don't).
    this.data = this.characteristics.includes(shortUuid(DATA_CHAR_UUID))
      ? await service.getCharacteristic(DATA_CHAR_UUID)
      : null;
    this.notify.addEventListener('characteristicvaluechanged', this.handleNotification);
    await this.notify.startNotifications();
  }

  async disconnect(): Promise<void> {
    if (this.notify) {
      this.notify.removeEventListener('characteristicvaluechanged', this.handleNotification);
      await this.notify.stopNotifications().catch(() => undefined);
    }
    this.device.gatt?.disconnect();
  }

  writeControl(data: Uint8Array): Promise<void> {
    return this.write(() => this.control, data);
  }

  writeData(data: Uint8Array): Promise<void> {
    if (this.connected && this.data === null) {
      return Promise.reject(new PrinterError('This printer has no data channel', 'unsupported'));
    }
    return this.write(() => this.data, data);
  }

  onNotify(listener: (data: Uint8Array) => void): () => void {
    this.notifyListeners.add(listener);
    return () => this.notifyListeners.delete(listener);
  }

  onDisconnect(listener: () => void): () => void {
    this.disconnectListeners.add(listener);
    return () => this.disconnectListeners.delete(listener);
  }

  private write(
    target: () => BluetoothRemoteGATTCharacteristic | null,
    data: Uint8Array,
  ): Promise<void> {
    const op = this.queue.then(() => {
      const characteristic = target();
      if (!characteristic) throw new PrinterError('Printer is not connected', 'disconnected');
      return characteristic.writeValueWithoutResponse(data);
    });
    this.queue = op.catch(() => undefined);
    return op;
  }

  private handleNotification = (): void => {
    const value = this.notify?.value;
    if (!value) return;
    const bytes = new Uint8Array(
      value.buffer.slice(value.byteOffset, value.byteOffset + value.byteLength),
    );
    for (const listener of this.notifyListeners) listener(bytes);
  };
}
