// Reuses ideas from mrinalghosh/thermo, packages/mxw01/test/fake-printer.ts (MIT License).
// Copyright (c) 2026 Mrinal Ghosh. Modifications for Inkless Studio.
// The MIT license text is reproduced in src/printer/mxw01/LICENSE-thermo.

import type { PrintMode, Raster } from '../../raster/types';
import { BYTES_PER_LINE, Command, PRINT_WIDTH } from '../mxw01/constants';
import { decodePacket, encodePacket } from '../mxw01/packet';
import type { Transport } from '../types';

export interface SimulatedFaults {
  noPaper: boolean;
  overheated: boolean;
  lowBattery: boolean;
}

export interface SimulatedTransportOptions {
  name?: string;
  faults?: Partial<SimulatedFaults>;
  /** Send the pause marker once a job has received this many data bytes. */
  flowControlPauseAfterBytes?: number;
  /** How long the pause lasts before the resume marker. Default 20 ms. */
  flowControlResumeDelayMs?: number;
  /** Delay between the end-of-data command and the "print done" notification. Default 50 ms. */
  finishDelayMs?: number;
  /** Send a B3 signing challenge after the firmware request, like some real firmwares. */
  sendSignChallenge?: boolean;
  batteryPercent?: number;
  temperatureC?: number;
}

const FIRMWARE = '1.9.3.1.2';
const NOTIFY_DELAY_MS = 1;
const PAUSE_MARKER = Uint8Array.of(0x22, 0x21, 0xae, 0x01, 0x01, 0x00, 0x10, 0x70, 0xff);
const RESUME_MARKER = Uint8Array.of(0x22, 0x21, 0xae, 0x01, 0x01, 0x00, 0x00, 0x00, 0xff);
const SIGN_CHALLENGE = Uint8Array.of(0, 1, 2, 3, 4, 5, 6, 7, 8, 9);

interface ActiveJob {
  mode: PrintMode;
  lines: number;
  chunks: Uint8Array[];
  received: number;
  paused: boolean;
}

function u16(payload: Uint8Array): number {
  return (payload[0] ?? 0) | ((payload[1] ?? 0) << 8);
}

/**
 * An in-memory MXW01 that answers like the real printer. Used by the tests and as the app's
 * demo printer, so it runs in the browser (no Node APIs).
 */
export class SimulatedTransport implements Transport {
  readonly name: string | undefined;
  readonly characteristics: readonly string[] = ['ae01', 'ae02', 'ae03'];
  connected = false;

  /** Every completed job, as received (including any padding the driver added). */
  readonly printedJobs: Raster[] = [];
  /** Line count each accepted A9 request declared, in order. */
  readonly requestedLines: number[] = [];
  /** Intensity bytes received, in order. */
  readonly intensities: number[] = [];
  readonly fed: number[] = [];
  readonly retracted: number[] = [];
  /** B3 signing replies received. */
  readonly signResponses: Uint8Array[] = [];
  /** Command ids received on the control characteristic, in order. */
  readonly receivedCommands: number[] = [];
  /** Total bytes received on the data characteristic. */
  dataBytesReceived = 0;

  private readonly options: SimulatedTransportOptions;
  private faults: SimulatedFaults;
  private job: ActiveJob | null = null;
  private notifyListeners = new Set<(data: Uint8Array) => void>();
  private disconnectListeners = new Set<() => void>();

  constructor(options: SimulatedTransportOptions = {}) {
    this.options = options;
    this.name = options.name ?? 'MXW01 (demo)';
    this.faults = { noPaper: false, overheated: false, lowBattery: false, ...options.faults };
  }

  /** Change the faults the printer reports, e.g. to run out of paper mid-print. */
  setFault(faults: Partial<SimulatedFaults>): void {
    this.faults = { ...this.faults, ...faults };
  }

  connect(): Promise<void> {
    this.connected = true;
    return Promise.resolve();
  }

  disconnect(): Promise<void> {
    this.drop();
    return Promise.resolve();
  }

  /** The link drops on its own (out of range, powered off). */
  drop(): void {
    if (!this.connected) return;
    this.connected = false;
    this.job = null;
    for (const listener of this.disconnectListeners) listener();
  }

  writeControl(packet: Uint8Array): Promise<void> {
    this.assertConnected();
    const decoded = decodePacket(packet);
    if (!decoded) return Promise.resolve();
    const { command, payload } = decoded;
    this.receivedCommands.push(command);
    switch (command) {
      case Command.GetStatus:
        this.reply(Command.GetStatus, this.statusPayload());
        break;
      case Command.GetVersion:
        this.reply(Command.GetVersion, [...new TextEncoder().encode(FIRMWARE)]);
        if (this.options.sendSignChallenge) this.reply(Command.SignChallenge, SIGN_CHALLENGE);
        break;
      case Command.SetIntensity:
        this.intensities.push(payload[0] ?? 0);
        this.reply(Command.SetIntensity, [0]);
        break;
      case Command.FeedPaper:
        this.fed.push(u16(payload));
        break;
      case Command.RetractPaper:
        this.retracted.push(u16(payload));
        break;
      case Command.Print:
        this.acceptJob(payload);
        break;
      case Command.PrintDataFlush:
        this.flush();
        break;
      case Command.CancelPrint:
        this.job = null;
        break;
      case Command.SignChallenge:
        this.signResponses.push(packet.slice());
        break;
    }
    return Promise.resolve();
  }

  writeData(chunk: Uint8Array): Promise<void> {
    this.assertConnected();
    const job = this.job;
    if (!job) return Promise.resolve();
    this.dataBytesReceived += chunk.length;
    job.chunks.push(chunk.slice());
    job.received += chunk.length;
    const { flowControlPauseAfterBytes } = this.options;
    if (
      flowControlPauseAfterBytes !== undefined &&
      !job.paused &&
      job.received >= flowControlPauseAfterBytes
    ) {
      job.paused = true;
      // Delivered before the write resolves, so the very next chunk already sees the pause.
      this.deliver(PAUSE_MARKER);
      setTimeout(() => {
        this.deliver(RESUME_MARKER);
      }, this.options.flowControlResumeDelayMs ?? 20);
    }
    return Promise.resolve();
  }

  onNotify(listener: (data: Uint8Array) => void): () => void {
    this.notifyListeners.add(listener);
    return () => this.notifyListeners.delete(listener);
  }

  onDisconnect(listener: () => void): () => void {
    this.disconnectListeners.add(listener);
    return () => this.disconnectListeners.delete(listener);
  }

  private acceptJob(payload: Uint8Array): void {
    const lines = u16(payload);
    const mode: PrintMode = payload[3] === 0x02 ? '4bpp' : '1bpp';
    if (this.currentFault() !== null) {
      this.reply(Command.Print, [1]);
      return;
    }
    this.requestedLines.push(lines);
    this.job = { mode, lines, chunks: [], received: 0, paused: false };
    this.reply(Command.Print, [0]);
  }

  private flush(): void {
    const job = this.job;
    if (!job) return;
    setTimeout(() => {
      // A cancel or a dropped link replaces the job; only finish the one that was flushed.
      if (this.job !== job) return;
      this.job = null;
      const data = new Uint8Array(job.received);
      let offset = 0;
      for (const chunk of job.chunks) {
        data.set(chunk, offset);
        offset += chunk.length;
      }
      this.printedJobs.push({
        mode: job.mode,
        width: PRINT_WIDTH,
        height: data.length / BYTES_PER_LINE[job.mode],
        data,
      });
      this.reply(Command.PrintComplete, [0x00, 0x66, 0x66]);
    }, this.options.finishDelayMs ?? 50);
  }

  /** The error code the printer reports, in priority order, or null. */
  private currentFault(): number | null {
    if (this.faults.noPaper) return 0x09;
    if (this.faults.overheated) return 0x04;
    if (this.faults.lowBattery) return 0x08;
    return null;
  }

  private statusPayload(): number[] {
    const fault = this.currentFault();
    return [
      this.job ? 0x01 : 0x00,
      0,
      0,
      this.options.batteryPercent ?? 90,
      this.options.temperatureC ?? 30,
      0,
      fault === null ? 0 : 1,
      fault ?? 0,
    ];
  }

  private reply(command: number, payload: ArrayLike<number>): void {
    const packet = encodePacket(command, payload);
    setTimeout(() => {
      this.deliver(packet);
    }, NOTIFY_DELAY_MS);
  }

  private deliver(data: Uint8Array): void {
    for (const listener of this.notifyListeners) listener(data);
  }

  private assertConnected(): void {
    if (!this.connected) throw new Error('Printer is not connected');
  }
}
