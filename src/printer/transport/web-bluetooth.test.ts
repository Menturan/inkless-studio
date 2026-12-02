import { afterEach, describe, expect, it, vi } from 'vitest';
import { connectBluetoothPrinter } from '../registry';
import { PrinterError } from '../types';
import { WebBluetoothTransport } from './web-bluetooth';

const full = (short: string) => `0000${short}-0000-1000-8000-00805f9b34fb`;

class FakeCharacteristic extends EventTarget implements BluetoothRemoteGATTCharacteristic {
  readonly uuid: string;
  readonly properties = { read: false, write: false, writeWithoutResponse: true, notify: true };
  readonly written: Uint8Array[] = [];
  constructor(short: string) {
    super();
    this.uuid = full(short);
  }
  startNotifications() {
    return Promise.resolve(this);
  }
  stopNotifications() {
    return Promise.resolve(this);
  }
  writeValueWithoutResponse(value: Uint8Array) {
    this.written.push(value);
    return Promise.resolve();
  }
}

/** A Bluetooth device with the AE30 service and the given characteristics. */
function fakeDevice(name: string, shorts: string[]) {
  const characteristics = shorts.map((short) => new FakeCharacteristic(short));
  const service: BluetoothRemoteGATTService = {
    getCharacteristics: () => Promise.resolve(characteristics),
    getCharacteristic: (uuid) => {
      const found = characteristics.find((characteristic) => characteristic.uuid === uuid);
      return found ? Promise.resolve(found) : Promise.reject(new Error('not found'));
    },
  };
  const link = { connected: false };
  const server: BluetoothRemoteGATTServer = {
    get connected() {
      return link.connected;
    },
    connect: () => {
      link.connected = true;
      return Promise.resolve(server);
    },
    disconnect: () => {
      link.connected = false;
    },
    getPrimaryService: () => Promise.resolve(service),
  };
  const device = Object.assign(new EventTarget(), { name, gatt: server });
  return { device, characteristics, server };
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('WebBluetoothTransport', () => {
  it('connects to a printer without a data channel', async () => {
    const { device } = fakeDevice('GB02', ['ae01', 'ae02', 'ae04']);
    const transport = new WebBluetoothTransport(device);
    await transport.connect();
    expect(transport.connected).toBe(true);
    expect(transport.characteristics).toEqual(['ae01', 'ae02', 'ae04']);
    await transport.writeControl(Uint8Array.of(1));
    await expect(transport.writeData(Uint8Array.of(1))).rejects.toMatchObject({
      reason: 'unsupported',
    });
  });

  it('uses the data channel when there is one', async () => {
    const { device, characteristics } = fakeDevice('MXW01', ['ae01', 'ae02', 'ae03']);
    const transport = new WebBluetoothTransport(device);
    await transport.connect();
    await transport.writeData(Uint8Array.of(7));
    expect(characteristics[2]?.written).toEqual([Uint8Array.of(7)]);
  });
});

describe('connectBluetoothPrinter', () => {
  it('turns away a wide printer before connecting to it', async () => {
    const { device, server } = fakeDevice('GT08', ['ae01', 'ae02']);
    const connect = vi.spyOn(server, 'connect');
    vi.stubGlobal('navigator', { bluetooth: { requestDevice: () => Promise.resolve(device) } });
    const failure = await connectBluetoothPrinter().catch((error: unknown) => error);
    expect(failure).toBeInstanceOf(PrinterError);
    expect(failure).toMatchObject({ reason: 'unsupported' });
    expect(connect).not.toHaveBeenCalled();
  });
});
