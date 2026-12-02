import type { Transport } from './types';

export interface FakeTransport {
  transport: Transport;
  writes: Uint8Array[];
  listenerCount: () => number;
}

/**
 * A minimal `Transport` for tests: records control writes and answers each with `reply`
 * (after 50 ms) or stays silent.
 */
export function fakeTransport(
  options: {
    name?: string;
    characteristics?: string[];
    reply?: Uint8Array | null;
    failWrite?: boolean;
  } = {},
): FakeTransport {
  const listeners = new Set<(data: Uint8Array) => void>();
  const writes: Uint8Array[] = [];
  const reply = options.reply ?? null;
  const transport: Transport = {
    name: options.name ?? 'test',
    connected: true,
    characteristics: options.characteristics ?? ['ae01', 'ae02'],
    connect: () => Promise.resolve(),
    disconnect: () => Promise.resolve(),
    writeControl: (data) => {
      writes.push(data);
      if (options.failWrite) return Promise.reject(new Error('gatt'));
      if (reply) {
        setTimeout(() => {
          for (const listener of listeners) listener(reply);
        }, 50);
      }
      return Promise.resolve();
    },
    writeData: () => Promise.resolve(),
    onNotify: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    onDisconnect: () => () => undefined,
  };
  return { transport, writes, listenerCount: () => listeners.size };
}
