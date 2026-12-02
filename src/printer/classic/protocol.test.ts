import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { settle, useFullFakeTimers } from '../mxw01/testTimers';
import { SimulatedClassicTransport } from '../transport/simulatedClassic';
import { SimulatedTransport } from '../transport/simulated';
import { commands } from './commands';
import { darknessSettings } from './density';
import { profileFor } from './models';
import { encodePacket, FrameDecoder, toHex } from './packet';
import { probeClassic } from './probe';
import { parseStatus } from './status';

describe('packets', () => {
  it('frames commands with a CRC over the payload', () => {
    expect(toHex(encodePacket(0xa4, [0x32]))).toBe('5178a4000100329eff');
    expect(toHex(encodePacket(0xa3, [0x00]))).toBe('5178a30001000000ff');
    expect(encodePacket(0xbe, [0x01])[7]).toBe(0x07);
  });

  it('encodes energy and feed as little-endian 16-bit', () => {
    expect(Array.from(commands.setEnergy(24000).subarray(6, 8))).toEqual([0xc0, 0x5d]);
    expect(Array.from(commands.feed(300).subarray(6, 8))).toEqual([0x2c, 0x01]);
  });

  it('never sets a speed that stops the paper', () => {
    expect(commands.setSpeed(1)[6]).toBe(4);
  });

  it('prefixes the start frame for models that want it', () => {
    expect(toHex(commands.startJob(true))).toBe('125178a30001000000ff');
    expect(toHex(commands.startJob(false))).toBe('5178a30001000000ff');
  });
});

describe('FrameDecoder', () => {
  const status = encodePacket(0xa3, [0x01, 0x00, 0x00]);
  const ready = Uint8Array.of(0x51, 0x78, 0xae, 0x01, 0x01, 0x00, 0x00, 0x00, 0xff);

  it('joins a frame split across notifications', () => {
    const decoder = new FrameDecoder();
    expect(decoder.push(status.subarray(0, 4))).toEqual([]);
    const frames = decoder.push(status.subarray(4));
    expect(frames).toHaveLength(1);
    expect(frames[0]?.command).toBe(0xa3);
    expect(Array.from(frames[0]?.payload ?? [])).toEqual([0x01, 0x00, 0x00]);
  });

  it('splits merged frames and skips noise and other protocols', () => {
    const decoder = new FrameDecoder();
    const mxw01 = Uint8Array.of(0x22, 0x21, 0xa1, 0x00, 0x00, 0x00, 0x00, 0xff);
    const merged = Uint8Array.from([0x00, 0x13, ...mxw01, ...status, ...ready]);
    expect(decoder.push(merged).map((frame) => frame.command)).toEqual([0xa3, 0xae]);
  });
});

describe('profileFor', () => {
  it('matches exact names, then the longest prefix', () => {
    expect(profileFor('GB03').newStartPacket).toBe(true);
    expect(profileFor('GB02').feedWithBlankRows).toBe(false);
    expect(profileFor('MX10').feedWithBlankRows).toBe(true);
    expect(profileFor('MXTP-100').feedWithBlankRows).toBe(true);
    expect(profileFor('GB03-xyz').newStartPacket).toBe(true);
  });

  it('feeds unknown models with blank rows', () => {
    expect(profileFor('SOMETHING')).toEqual({
      feedWithBlankRows: true,
      newStartPacket: false,
      rowDelayMs: 10,
    });
    expect(profileFor(undefined).feedWithBlankRows).toBe(true);
  });
});

describe('parseStatus', () => {
  it('maps the flag bits', () => {
    expect(parseStatus(Uint8Array.of(0x00))).toEqual({
      activity: 'standby',
      batteryPercent: null,
      temperatureC: null,
      fault: null,
    });
    expect(parseStatus(Uint8Array.of(0x01))?.fault).toBe('no-paper');
    expect(parseStatus(Uint8Array.of(0x02))?.fault).toBe('unknown');
    expect(parseStatus(Uint8Array.of(0x04))?.fault).toBe('overheated');
    expect(parseStatus(Uint8Array.of(0x08))?.fault).toBe('low-battery');
    expect(parseStatus(Uint8Array.of(0x10))?.fault).toBeNull();
    expect(parseStatus(Uint8Array.of(0x80))?.activity).toBe('printing');
    expect(parseStatus(new Uint8Array(0))).toBeNull();
  });
});

describe('darknessSettings', () => {
  it('covers levels 1 to 5 and nothing else', () => {
    expect(darknessSettings(1)).toEqual({ energy: 8000, speed: 32 });
    expect(darknessSettings(4)).toEqual({ energy: 24000, speed: 32 });
    expect(darknessSettings(0)).toBeNull();
    expect(darknessSettings(6)).toBeNull();
    expect(darknessSettings(2.5)).toBeNull();
  });
});

describe('probeClassic', () => {
  beforeEach(useFullFakeTimers);
  afterEach(() => {
    vi.useRealTimers();
  });

  it('recognises a classic printer, even one with AE03', async () => {
    const transport = new SimulatedClassicTransport({ name: 'MX10', withDataCharacteristic: true });
    await transport.connect();
    await expect(settle(probeClassic(transport))).resolves.toBe(true);
  });

  it('does not mistake an MXW01 for a classic printer', async () => {
    const transport = new SimulatedTransport();
    await transport.connect();
    await expect(settle(probeClassic(transport))).resolves.toBe(false);
  });

  it('gives up on a silent device', async () => {
    const transport = new SimulatedClassicTransport({ silent: true });
    await transport.connect();
    await expect(settle(probeClassic(transport))).resolves.toBe(false);
  });
});
