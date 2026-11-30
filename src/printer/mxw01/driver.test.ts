import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { Raster } from '../../raster/types';
import { PrinterError, type PrinterConnection } from '../types';
import { SimulatedTransport, type SimulatedTransportOptions } from '../transport/simulated';
import { Command } from './constants';
import { mxw01Driver } from './driver';
import { settle, useFullFakeTimers } from './testTimers';
import { vi } from 'vitest';

beforeEach(useFullFakeTimers);
afterEach(() => {
  vi.useRealTimers();
});

function raster(mode: Raster['mode'], height: number, fill = 0x0f): Raster {
  const bytesPerRow = mode === '1bpp' ? 48 : 192;
  return { mode, width: 384, height, data: new Uint8Array(bytesPerRow * height).fill(fill) };
}

async function connect(
  options?: SimulatedTransportOptions,
): Promise<{ transport: SimulatedTransport; printer: PrinterConnection }> {
  const transport = new SimulatedTransport(options);
  const printer = await settle(mxw01Driver.connect(transport));
  return { transport, printer };
}

describe('mxw01Driver', () => {
  it('describes the MXW01', () => {
    expect(mxw01Driver.id).toBe('mxw01');
    expect(mxw01Driver.displayName).toBe('MXW01');
    expect(mxw01Driver.capabilities).toMatchObject({
      widthDots: 384,
      dotsPerMm: 8,
      modes: ['1bpp', '4bpp'],
      darknessLevels: 5,
    });
    expect(mxw01Driver.bluetoothServices).toEqual([
      '0000ae30-0000-1000-8000-00805f9b34fb',
      '0000af30-0000-1000-8000-00805f9b34fb',
    ]);
  });

  it('reads firmware and maps the status on connect', async () => {
    const { printer } = await connect({ batteryPercent: 150, temperatureC: 31 });
    expect(printer.firmware).toBe('1.9.3.1.2');
    expect(printer.name).toBe('MXW01 (demo)');
    expect(printer.status).toEqual({
      activity: 'standby',
      batteryPercent: 100,
      temperatureC: 31,
      fault: null,
    });
  });

  it('maps faults', async () => {
    const { printer, transport } = await connect();
    transport.setFault({ lowBattery: true });
    expect((await settle(printer.getStatus())).fault).toBe('low-battery');
    transport.setFault({ lowBattery: false, overheated: true });
    expect((await settle(printer.getStatus())).fault).toBe('overheated');
  });

  it('runs a full job: status, intensity, print request, data, flush, completion', async () => {
    const { printer, transport } = await connect();
    const input = raster('1bpp', 100);
    const fractions: number[] = [];

    await settle(
      printer.print({ raster: input, darkness: 3, onProgress: (f) => fractions.push(f) }),
    );

    // Status probes are interleaved with the data transfer, so compare the other commands.
    expect(transport.receivedCommands.filter((id) => id !== Command.GetStatus)).toEqual([
      Command.GetVersion,
      Command.SetIntensity,
      Command.Print,
      Command.PrintDataFlush,
    ]);
    expect(transport.receivedCommands.slice(0, 3)).toEqual([
      Command.GetVersion,
      Command.GetStatus,
      Command.GetStatus,
    ]);
    expect(transport.receivedCommands.at(-1)).toBe(Command.GetStatus);
    expect(transport.intensities).toEqual([0x5d]);
    expect(transport.printedJobs).toHaveLength(1);
    expect(transport.printedJobs[0]).toEqual(input);
    expect(fractions.at(-1)).toBe(1);
    expect(fractions.every((f, i) => i === 0 || f >= (fractions[i - 1] ?? 0))).toBe(true);
    expect(printer.printing).toBe(false);
  });

  it('pads short jobs to 90 lines', async () => {
    const { printer, transport } = await connect();
    const input = raster('1bpp', 10, 0xff);
    await settle(printer.print({ raster: input, darkness: 5 }));

    const job = transport.printedJobs[0];
    expect(transport.requestedLines).toEqual([90]);
    expect(job?.height).toBe(90);
    expect(job?.data.subarray(0, input.data.length)).toEqual(input.data);
    expect(job?.data.subarray(input.data.length).every((b) => b === 0)).toBe(true);
    expect(transport.intensities).toEqual([0x62]);
  });

  it('sends 4bpp jobs as 192-byte rows', async () => {
    const { printer, transport } = await connect();
    const input = raster('4bpp', 120);
    await settle(printer.print({ raster: input, darkness: 1 }));

    expect(transport.printedJobs[0]).toEqual(input);
    expect(transport.printedJobs[0]?.data.length).toBe(192 * 120);
    expect(transport.intensities).toEqual([0x4b]);
  });

  it('refuses rasters that are not 384 dots wide', async () => {
    const { printer, transport } = await connect();
    const narrow: Raster = { mode: '1bpp', width: 256, height: 90, data: new Uint8Array(32 * 90) };
    await expect(settle(printer.print({ raster: narrow, darkness: 3 }))).rejects.toMatchObject({
      reason: 'unsupported',
    });
    expect(transport.dataBytesReceived).toBe(0);
  });

  it('refuses a darkness outside 1-5', async () => {
    const { printer } = await connect();
    await expect(
      settle(printer.print({ raster: raster('1bpp', 90), darkness: 6 })),
    ).rejects.toMatchObject({ reason: 'unsupported' });
  });

  it('stops sending while the printer has paused the stream', async () => {
    const { printer, transport } = await connect({
      flowControlPauseAfterBytes: 48 * 10,
      flowControlResumeDelayMs: 300,
    });
    const input = raster('1bpp', 100);
    const job = printer.print({ raster: input, darkness: 3 });

    await vi.advanceTimersByTimeAsync(400);
    expect(transport.dataBytesReceived).toBe(48 * 10);
    await vi.advanceTimersByTimeAsync(600);
    expect(transport.dataBytesReceived).toBeGreaterThan(48 * 10);

    await settle(job);
    expect(transport.printedJobs[0]).toEqual(input);
  });

  it('refuses to print when the printer has no paper', async () => {
    const { printer, transport } = await connect({ faults: { noPaper: true } });
    const error = await settle(printer.print({ raster: raster('1bpp', 90), darkness: 3 })).catch(
      (caught: unknown) => caught,
    );
    expect(error).toBeInstanceOf(PrinterError);
    expect(error).toMatchObject({ reason: 'no-paper' });
    expect(transport.dataBytesReceived).toBe(0);
  });

  it('cancels the job and reports a fault that appears mid-transfer', async () => {
    const { printer, transport } = await connect();
    const outcome = printer
      .print({ raster: raster('1bpp', 200), darkness: 3 })
      .catch((caught: unknown) => caught);

    await vi.advanceTimersByTimeAsync(300);
    transport.setFault({ noPaper: true });

    expect(await settle(outcome)).toMatchObject({ reason: 'no-paper' });
    expect(transport.receivedCommands.at(-1)).toBe(Command.CancelPrint);
    expect(transport.dataBytesReceived).toBeLessThan(48 * 200);
    expect(transport.printedJobs).toHaveLength(0);
  });

  it('aborts through the AbortSignal', async () => {
    const { printer, transport } = await connect();
    const controller = new AbortController();
    const outcome = printer
      .print({ raster: raster('1bpp', 200), darkness: 3, signal: controller.signal })
      .catch((caught: unknown) => caught);

    await vi.advanceTimersByTimeAsync(300);
    controller.abort();

    expect(await settle(outcome)).toMatchObject({ reason: 'aborted' });
    expect(transport.receivedCommands).toContain(Command.CancelPrint);
    expect(transport.printedJobs).toHaveLength(0);
    expect(printer.printing).toBe(false);
  });

  it('feeds and retracts paper', async () => {
    const { printer, transport } = await connect();
    await settle(printer.feed(40));
    await settle(printer.retract(16));
    expect(transport.fed).toEqual([40]);
    expect(transport.retracted).toEqual([16]);
  });

  it('answers the signing challenge', async () => {
    const { transport } = await connect({ sendSignChallenge: true });
    // The HMAC runs on the real crypto thread pool, so wait on the real clock.
    await vi.waitFor(() => {
      expect(transport.signResponses).toHaveLength(1);
    });
    expect(transport.signResponses[0]).toHaveLength(42);
  });

  it('reports a dropped link as disconnected', async () => {
    const { printer, transport } = await connect();
    const events: string[] = [];
    printer.on('disconnect', () => events.push('disconnect'));
    transport.drop();
    expect(events).toEqual(['disconnect']);
    await expect(settle(printer.feed(8))).rejects.toMatchObject({ reason: 'disconnected' });
  });
});
