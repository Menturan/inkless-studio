import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Raster } from '../../raster/types';
import { settle, useFullFakeTimers } from '../mxw01/testTimers';
import {
  SimulatedClassicTransport,
  type SimulatedClassicOptions,
} from '../transport/simulatedClassic';
import { PrinterError, type PrinterFailure } from '../types';
import { Command } from './constants';
import { classicDriver } from './driver';

beforeEach(useFullFakeTimers);
afterEach(() => {
  vi.useRealTimers();
});

/** `rows` rows of 384 dots; every third row blank, the others patterned by row number. */
function raster(rows: number): Raster {
  const data = new Uint8Array(rows * 48);
  for (let row = 0; row < rows; row++) {
    if (row % 3 === 2) continue;
    data.fill(row & 0xff, row * 48, row * 48 + 48);
    data[row * 48] = 0x01;
  }
  return { width: 384, height: rows, mode: '1bpp', data };
}

async function connect(options: SimulatedClassicOptions = {}) {
  const transport = new SimulatedClassicTransport(options);
  const printer = await settle(classicDriver.connect(transport));
  transport.commands.length = 0;
  return { transport, printer };
}

async function failure(promise: Promise<unknown>): Promise<PrinterFailure | 'none'> {
  try {
    await settle(promise);
    return 'none';
  } catch (error) {
    if (error instanceof PrinterError) return error.reason;
    throw error;
  }
}

describe('ClassicPrinter', () => {
  it('describes a 1-bit, experimental printer that cannot retract', async () => {
    const { printer } = await connect();
    expect(printer.driverId).toBe('classic');
    expect(printer.experimental).toBe(true);
    expect(printer.capabilities.modes).toEqual(['1bpp']);
    expect(printer.capabilities.canRetract).toBe(false);
    expect(printer.status?.fault).toBeNull();
  });

  it('sends the job in the vendor order with every row intact', async () => {
    const { transport, printer } = await connect();
    const job = raster(9);
    const progress: number[] = [];
    await settle(printer.print({ raster: job, darkness: 4, onProgress: (p) => progress.push(p) }));
    const rows = Array.from({ length: 9 }, () => Command.DrawRow);
    expect(transport.commands).toEqual([
      Command.GetStatus,
      Command.GetStatus,
      Command.SetQuality,
      Command.Lattice,
      Command.SetEnergy,
      Command.SetMode,
      Command.SetSpeed,
      Command.ApplySettings,
      ...rows,
      Command.SetSpeed,
      Command.Lattice,
      Command.GetStatus,
    ]);
    expect(transport.rows).toHaveLength(9);
    transport.rows.forEach((row, index) => {
      expect(row).toEqual(job.data.subarray(index * 48, index * 48 + 48));
    });
    expect(transport.energies).toEqual([24000]);
    expect(transport.speeds).toEqual([32, 25]);
    expect(transport.fed).toEqual([]);
    expect(progress.at(-1)).toBe(1);
  });

  it('opens a GB03 job with the prefixed start frame', async () => {
    const { transport, printer } = await connect({ name: 'GB03' });
    await settle(printer.print({ raster: raster(2), darkness: 3 }));
    expect(transport.commands.slice(0, 3)).toEqual([Command.GetStatus, 0x12, Command.GetStatus]);
  });

  it('waits while the printer asks to pause', async () => {
    const { transport, printer } = await connect({
      flowControlPauseAfterRows: 4,
      flowControlResumeDelayMs: 500,
    });
    await settle(printer.print({ raster: raster(20), darkness: 3 }));
    expect(transport.rows).toHaveLength(20);
  });

  it('fails when a pause never ends', async () => {
    const { printer } = await connect({
      flowControlPauseAfterRows: 4,
      flowControlResumeDelayMs: 60_000,
    });
    expect(await failure(printer.print({ raster: raster(20), darkness: 3 }))).toBe('timeout');
  });

  it('finishes on the status reply when the printer never says done', async () => {
    const { printer } = await connect({ sendsDoneSignal: false });
    const started = Date.now();
    await settle(printer.print({ raster: raster(3), darkness: 3 }));
    expect(Date.now() - started).toBeLessThan(5000);
  });

  it('assumes the job finished when the printer stays silent afterwards', async () => {
    const { transport, printer } = await connect();
    const logs: string[] = [];
    printer.on('log', (line) => logs.push(line));
    // From now on nothing comes back: no status, no done signal.
    transport.setSilent(true);
    const started = Date.now();
    await settle(printer.print({ raster: raster(3), darkness: 3 }));
    expect(Date.now() - started).toBeGreaterThanOrEqual(20_000);
    expect(logs.some((line) => line.includes('assuming'))).toBe(true);
  });

  it.each([
    ['noPaper', 'no-paper'],
    ['overheated', 'overheated'],
    ['lowBattery', 'low-battery'],
    ['coverOpen', 'unknown'],
  ] as const)('refuses to start when the printer reports %s', async (fault, reason) => {
    const { transport, printer } = await connect();
    transport.setFault({ [fault]: true });
    expect(await failure(printer.print({ raster: raster(3), darkness: 3 }))).toBe(reason);
    expect(transport.rows).toHaveLength(0);
  });

  it('stops and closes the job when cancelled', async () => {
    const { transport, printer } = await connect();
    const controller = new AbortController();
    const job = printer.print({
      raster: raster(50),
      darkness: 3,
      signal: controller.signal,
      onProgress: (p) => {
        if (p >= 0.2) controller.abort();
      },
    });
    expect(await failure(job)).toBe('aborted');
    expect(transport.rows.length).toBeLessThan(50);
    expect(transport.commands.slice(-2)).toEqual([Command.Lattice, Command.GetStatus]);
  });

  it('reports a dropped link mid-job', async () => {
    const { transport, printer } = await connect();
    const job = printer.print({
      raster: raster(50),
      darkness: 3,
      onProgress: (p) => {
        if (p >= 0.2) transport.drop();
      },
    });
    expect(await failure(job)).toBe('disconnected');
  });

  it('rejects jobs it cannot print', async () => {
    const { printer } = await connect();
    const grey: Raster = { width: 384, height: 1, mode: '4bpp', data: new Uint8Array(192) };
    const narrow: Raster = { width: 200, height: 1, mode: '1bpp', data: new Uint8Array(25) };
    expect(await failure(printer.print({ raster: grey, darkness: 3 }))).toBe('unsupported');
    expect(await failure(printer.print({ raster: narrow, darkness: 3 }))).toBe('unsupported');
    expect(await failure(printer.print({ raster: raster(2), darkness: 9 }))).toBe('unsupported');
    expect(await failure(printer.retract(10))).toBe('unsupported');
  });

  it('rejects a second job while one is running', async () => {
    const { printer } = await connect();
    const first = printer.print({ raster: raster(30), darkness: 3 });
    expect(await failure(printer.print({ raster: raster(2), darkness: 3 }))).toBe('busy');
    await settle(first);
  });

  it('feeds MX printers with blank rows and others natively', async () => {
    const mx = await connect({ name: 'MX10' });
    await settle(mx.printer.feed(5));
    expect(mx.transport.rows).toEqual(Array.from({ length: 5 }, () => new Uint8Array(48)));
    expect(mx.transport.fed).toEqual([]);

    const gb = await connect({ name: 'GB01' });
    await settle(gb.printer.feed(80));
    expect(gb.transport.fed).toEqual([80]);
    expect(gb.transport.rows).toEqual([]);
  });
});
