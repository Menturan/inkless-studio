import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { settle, useFullFakeTimers } from './mxw01/testTimers';
import { probeForReply } from './probe';
import { fakeTransport } from './testTransport';

beforeEach(useFullFakeTimers);
afterEach(() => {
  vi.useRealTimers();
});

const REQUEST = Uint8Array.of(0x51, 0x78, 0xa3, 0x00, 0x01, 0x00, 0x00, 0x00, 0xff);

describe('probeForReply', () => {
  it('is true when a reply in the protocol arrives', async () => {
    const fake = fakeTransport({
      reply: Uint8Array.of(0x51, 0x78, 0xa3, 0x01, 0x03, 0x00, 0, 0, 0, 0, 0xff),
    });
    await expect(settle(probeForReply(fake.transport, REQUEST, [0x51, 0x78]))).resolves.toBe(true);
    expect(fake.writes).toHaveLength(1);
    expect(fake.listenerCount()).toBe(0);
  });

  it('is false for a reply in the other protocol, after asking twice', async () => {
    const fake = fakeTransport({
      reply: Uint8Array.of(0x22, 0x21, 0xa1, 0x00, 0x00, 0x00, 0x00, 0xff),
    });
    await expect(settle(probeForReply(fake.transport, REQUEST, [0x51, 0x78]))).resolves.toBe(false);
    expect(fake.writes).toHaveLength(2);
    expect(fake.listenerCount()).toBe(0);
  });

  it('is false when the printer stays silent', async () => {
    const fake = fakeTransport();
    const started = Date.now();
    await expect(settle(probeForReply(fake.transport, REQUEST, [0x51, 0x78]))).resolves.toBe(false);
    expect(Date.now() - started).toBeGreaterThanOrEqual(2000);
    expect(fake.listenerCount()).toBe(0);
  });

  it('is false when the write fails', async () => {
    const fake = fakeTransport({ failWrite: true });
    await expect(settle(probeForReply(fake.transport, REQUEST, [0x51, 0x78]))).resolves.toBe(false);
    expect(fake.listenerCount()).toBe(0);
  });
});
