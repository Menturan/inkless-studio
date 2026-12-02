import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  PrinterError,
  SimulatedTransport,
  mxw01Driver,
  type PrinterConnection,
} from '../../printer';
import { Command } from '../../printer/mxw01/constants';
import { settle, useFullFakeTimers } from '../../printer/mxw01/testTimers';
import type { Raster } from '../../raster/types';
import { friendlyPrinterError, toPrinterFailure } from '../errors/friendlyPrinterError';
import type { PrintJob } from './buildPrintJob';
import { runPrintJob } from './runPrintJob';

const screen = vi.hoisted(() => {
  const letLock = vi.fn();
  return { letLock, keepOn: vi.fn(() => letLock) };
});
vi.mock('../../lib/screenWakeLock', () => ({ keepScreenOn: screen.keepOn }));

beforeEach(() => {
  useFullFakeTimers();
  screen.keepOn.mockClear();
  screen.letLock.mockClear();
});
afterEach(() => {
  vi.useRealTimers();
});

function job(retractDots = 0, height = 64): PrintJob {
  const raster: Raster = {
    mode: '1bpp',
    width: 384,
    height,
    data: new Uint8Array(48 * height).fill(0xff),
  };
  return { raster, retractDots, pitchMm: 8, outlines: [] };
}

async function connect(): Promise<{
  transport: SimulatedTransport;
  connection: PrinterConnection;
}> {
  const transport = new SimulatedTransport();
  return { transport, connection: await settle(mxw01Driver.connect(transport)) };
}

const BASE = { darkness: 4, heatProtection: true, labelMode: false };

describe('runPrintJob', () => {
  it('prints the composed raster at the chosen darkness and reports progress', async () => {
    const { transport, connection } = await connect();
    const progress: number[] = [];
    await settle(
      runPrintJob({
        ...BASE,
        connection,
        job: job(),
        onProgress: (fraction) => progress.push(fraction),
      }),
    );
    expect(transport.printedJobs).toHaveLength(1);
    expect(transport.printedJobs[0]).toMatchObject({ width: 384 });
    expect(transport.intensities).toHaveLength(1);
    expect(progress.at(-1)).toBe(1);
    expect(transport.retracted).toEqual([]);
  });

  it('retracts the paper before printing when the job asks for it', async () => {
    const { transport, connection } = await connect();
    await settle(runPrintJob({ ...BASE, connection, job: job(16) }));
    expect(transport.retracted).toEqual([16]);
    expect(transport.printedJobs).toHaveLength(1);
    const { receivedCommands } = transport;
    expect(receivedCommands.indexOf(Command.RetractPaper)).toBeGreaterThanOrEqual(0);
    expect(receivedCommands.indexOf(Command.RetractPaper)).toBeLessThan(
      receivedCommands.indexOf(Command.Print),
    );
  });

  it('rejects with the printer failure, which maps to friendly copy', async () => {
    const { transport, connection } = await connect();
    transport.setFault({ noPaper: true });
    const failure = await settle(
      runPrintJob({ ...BASE, connection, job: job() }).catch((error: unknown) => error),
    );
    expect(failure).toBeInstanceOf(PrinterError);
    expect(friendlyPrinterError(toPrinterFailure(failure))).toBe('The printer is out of paper.');
    expect(transport.printedJobs).toHaveLength(0);
  });

  it('stops when the signal fires during the print', async () => {
    const { transport, connection } = await connect();
    const controller = new AbortController();
    const running = runPrintJob({
      ...BASE,
      connection,
      job: job(0, 2000),
      signal: controller.signal,
    }).catch((error: unknown) => error);
    controller.abort();
    const failure = await settle(running);
    expect(toPrinterFailure(failure)).toBe('aborted');
    expect(transport.printedJobs).toHaveLength(0);
  });

  it('does not touch the printer when already cancelled', async () => {
    const { transport, connection } = await connect();
    const controller = new AbortController();
    controller.abort();
    const failure = await runPrintJob({
      ...BASE,
      connection,
      job: job(16),
      signal: controller.signal,
    }).catch((error: unknown) => error);
    expect(toPrinterFailure(failure)).toBe('aborted');
    expect(transport.retracted).toEqual([]);
  });

  it('keeps the screen on while printing and lets it lock afterwards', async () => {
    const { connection } = await connect();
    const running = runPrintJob({ ...BASE, connection, job: job() });
    expect(screen.keepOn).toHaveBeenCalledTimes(1);
    expect(screen.letLock).not.toHaveBeenCalled();
    await settle(running);
    expect(screen.letLock).toHaveBeenCalledTimes(1);
  });

  it('lets the screen lock again when the job fails', async () => {
    const { connection } = await connect();
    const failing: PrinterConnection = {
      ...connection,
      print: () => Promise.reject(new PrinterError('x', 'no-paper')),
    };
    await runPrintJob({ ...BASE, connection: failing, job: job() }).catch(() => undefined);
    expect(screen.letLock).toHaveBeenCalledTimes(1);
  });
});
