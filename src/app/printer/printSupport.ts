import { isIosDevice } from '../../lib/isIosDevice';
import { WebBluetoothTransport } from '../../printer';

export type PrintSupport = 'bluetooth' | 'ios' | 'other-browser';

/** Where printing works: here over Bluetooth, only through another iPhone app, or in another browser. */
export function choosePrintSupport(input: { bluetooth: boolean; ios: boolean }): PrintSupport {
  if (input.bluetooth) return 'bluetooth';
  return input.ios ? 'ios' : 'other-browser';
}

/** `choosePrintSupport` for the browser this runs in. */
export function printSupport(): PrintSupport {
  return choosePrintSupport({
    bluetooth: WebBluetoothTransport.isSupported(),
    ios: isIosDevice(navigator),
  });
}
