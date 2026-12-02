import type { Transport } from './types';

export interface ProbeOptions {
  /** How long to wait for a reply per attempt. Default 1000 ms. */
  timeoutMs?: number;
  /** How many times to ask. Default 2. */
  attempts?: number;
}

/**
 * Send `request` on the control characteristic and resolve true if a notification starting
 * with `preamble` arrives in time. A printer that doesn't speak the protocol ignores the
 * request, so silence (or a write error) means false. Leaves no listener behind.
 */
export async function probeForReply(
  transport: Transport,
  request: Uint8Array,
  preamble: readonly number[],
  options: ProbeOptions = {},
): Promise<boolean> {
  const timeoutMs = options.timeoutMs ?? 1000;
  const attempts = options.attempts ?? 2;
  let answer: (() => void) | null = null;
  const answered = new Promise<true>((resolve) => {
    answer = () => {
      resolve(true);
    };
  });
  const unsubscribe = transport.onNotify((data) => {
    if (preamble.every((byte, index) => data[index] === byte)) answer?.();
  });
  try {
    for (let attempt = 0; attempt < attempts; attempt++) {
      try {
        await transport.writeControl(request);
      } catch {
        return false;
      }
      let timer: ReturnType<typeof setTimeout> | undefined;
      const timedOut = new Promise<false>((resolve) => {
        timer = setTimeout(() => {
          resolve(false);
        }, timeoutMs);
      });
      const result = await Promise.race([answered, timedOut]);
      clearTimeout(timer);
      if (result) return true;
    }
    return false;
  } finally {
    unsubscribe();
  }
}
