// Ported from mrinalghosh/thermo, packages/mxw01/src/printer.ts (MIT License).
// Copyright (c) 2026 Mrinal Ghosh. Modifications for Inkless Studio.
// The MIT license text is reproduced in src/printer/mxw01/LICENSE-thermo.

import type { PrintMode } from '../../raster/types';
import { PrinterError, type PrinterFault, type Transport } from '../types';
import { commands } from './commands';
import {
  BYTES_PER_LINE,
  Command,
  DEFAULT_CHUNK_DELAY_MS,
  DEFAULT_CHUNK_SIZE,
  MIN_LINES,
} from './constants';
import {
  coverageRatio,
  intensityForLevel,
  limitIntensityForHeat,
  startDelayMs,
  type DarknessLevel,
} from './density';
import { decodePacket, flowControlSignal, toHex, type DecodedPacket } from './packet';
import { buildSignResponse } from './sign';
import { headTypeFromFirmware, parseStatus, type HeadType, type MXW01Status } from './status';

export interface PrintJob {
  mode: PrintMode;
  /** Packed raster rows: 48 bytes per line in 1bpp mode, 192 in 4bpp mode. */
  data: Uint8Array;
  /** Use the printer's label mode (A9 mode byte 01). Experimental; 1bpp only. */
  labelMode?: boolean;
}

export interface PrintOptions {
  /** Darkness on the vendor app's 1-5 scale. Ignored when `intensity` is set. Default 3. */
  darkness?: DarknessLevel;
  /** Raw intensity byte (0-255). */
  intensity?: number;
  /** Lower the intensity when the head is hot, like the vendor app. Default true. */
  heatProtection?: boolean;
  signal?: AbortSignal;
  onProgress?: (sentBytes: number, totalBytes: number) => void;
  /** Override the printer's default transfer pacing for this job. */
  chunkSize?: number;
  chunkDelayMs?: number;
}

export interface PrinterOptions {
  chunkSize?: number;
  chunkDelayMs?: number;
  responseTimeoutMs?: number;
  /** How often to ask for status while waiting for a print to finish. Default 500 ms. */
  statusPollMs?: number;
}

export interface PrinterInfo {
  firmware: string | null;
  headType: HeadType;
}

interface Events {
  status: MXW01Status;
  info: PrinterInfo;
  log: string;
  disconnect: undefined;
}

interface Waiter {
  commands: number[];
  resolve: (packet: DecodedPacket | null) => void;
  reject: (error: Error) => void;
  timer: ReturnType<typeof setTimeout>;
}

/** A printer that stops answering status requests for this long is assumed finished. */
const COMPLETION_QUIET_MS = 3000;
/** Stop waiting if the printer still hasn't reported printing this long after the data. */
const COMPLETION_START_MS = 5000;
const STATUS_REPLY_TIMEOUT_MS = 1000;
/**
 * How often to ask for status during the transfer: often until the printer starts (to see
 * how much data it waits for), then about once a second to measure round trips.
 */
const PROBE_INTERVAL_MS = { beforeStart: 250, printing: 1000 };
const FLOW_RESUME_TIMEOUT_MS = 30_000;

type Listener = (value: never) => void;

export class MXW01Printer {
  readonly transport: Transport;
  status: MXW01Status | null = null;
  info: PrinterInfo = { firmware: null, headType: 'unknown' };

  private readonly chunkSize: number;
  private readonly chunkDelayMs: number;
  private readonly responseTimeoutMs: number;
  private readonly statusPollMs: number;
  private listeners = new Map<keyof Events, Set<Listener>>();
  private waiters = new Set<Waiter>();
  private unsubscribe: (() => void)[] = [];
  private paused = false;
  private resumeWaiters: { resolve: () => void; reject: (error: Error) => void }[] = [];
  private busy = false;
  private lastIntensity: number | null = null;
  // Timing for the activity log, so slow prints can be traced to a phase.
  private jobStartedAt = 0;
  private jobState: MXW01Status['state'] | null = null;
  private jobLines = { sent: 0, total: 0 };
  /** Set once all data is sent; `done` once the printer then says it has finished (AA). */
  private jobEnd: { done: boolean } | null = null;
  private pausedAt: number | null = null;

  constructor(transport: Transport, options: PrinterOptions = {}) {
    this.transport = transport;
    this.chunkSize = options.chunkSize ?? DEFAULT_CHUNK_SIZE;
    this.chunkDelayMs = options.chunkDelayMs ?? DEFAULT_CHUNK_DELAY_MS;
    this.responseTimeoutMs = options.responseTimeoutMs ?? 5000;
    this.statusPollMs = options.statusPollMs ?? 500;
  }

  get connected(): boolean {
    return this.transport.connected;
  }

  get printing(): boolean {
    return this.busy;
  }

  on<K extends keyof Events>(event: K, listener: (value: Events[K]) => void): () => void {
    let set = this.listeners.get(event);
    if (!set) {
      set = new Set();
      this.listeners.set(event, set);
    }
    const registered = set;
    registered.add(listener);
    return () => registered.delete(listener);
  }

  /** Safe to call again after a disconnect to reconnect the same device. */
  async connect(): Promise<void> {
    for (const off of this.unsubscribe.splice(0)) off();
    // The printer may have been power-cycled since we last talked: resend intensity.
    this.paused = false;
    this.pausedAt = null;
    this.lastIntensity = null;
    this.unsubscribe.push(
      this.transport.onNotify(this.handleNotification),
      this.transport.onDisconnect(this.handleDisconnect),
    );
    // Transports treat connect() on an open link as a no-op, so the caller may connect first.
    await this.transport.connect();
    this.log(`Connected to ${this.transport.name ?? 'printer'}`);
    // The vendor app waits briefly, then asks for the firmware version.
    await sleep(200);
    await this.request(commands.getVersion(), [Command.GetVersion], 1000, false);
    await this.getStatus().catch((error: unknown) => {
      this.log(`Status unavailable: ${describeThrown(error)}`);
    });
  }

  async disconnect(): Promise<void> {
    for (const off of this.unsubscribe.splice(0)) off();
    await this.transport.disconnect();
    this.rejectWaiters(new PrinterError('Disconnected', 'disconnected'));
  }

  async getStatus(): Promise<MXW01Status> {
    const packet = await this.request(
      commands.getStatus(),
      [Command.GetStatus],
      this.responseTimeoutMs,
    );
    const status = packet && parseStatus(packet.payload);
    if (!status) throw new PrinterError('Malformed status response', 'timeout');
    return status;
  }

  async feed(lines: number): Promise<void> {
    this.assertIdle();
    await this.transport.writeControl(commands.feed(lines));
  }

  async retract(lines: number): Promise<void> {
    this.assertIdle();
    await this.transport.writeControl(commands.retract(lines));
  }

  private assertIdle(): void {
    if (this.busy) throw new PrinterError("Can't move paper while printing", 'busy');
  }

  async print(job: PrintJob, options: PrintOptions = {}): Promise<void> {
    if (this.busy) throw new PrinterError('A print job is already running', 'busy');
    this.busy = true;
    this.jobStartedAt = performance.now();
    this.jobState = null;
    this.jobLines = { sent: 0, total: 0 };
    this.jobEnd = null;
    try {
      await this.runJob(job, options);
    } finally {
      this.busy = false;
    }
  }

  private async runJob(job: PrintJob, options: PrintOptions): Promise<void> {
    const { mode } = job;
    const bytesPerLine = BYTES_PER_LINE[mode];
    if (job.data.length === 0 || job.data.length % bytesPerLine !== 0) {
      throw new RangeError(
        `Raster length must be a positive multiple of ${String(bytesPerLine)} bytes`,
      );
    }
    const data = padLines(job.data, bytesPerLine, MIN_LINES);
    const lines = data.length / bytesPerLine;
    if (lines > 0xffff) throw new RangeError('Job is too long (max 65535 lines)');

    const status = await this.getStatus();
    if (!status.ok) {
      throw new PrinterError(describeError(status.error), status.error ?? 'unknown');
    }

    const heat = {
      mode,
      temperatureC: status.temperatureC,
      headType: this.info.headType,
      coverage: mode === '1bpp' ? coverageRatio(job.data) : 0,
    };
    let intensity = options.intensity ?? intensityForLevel(options.darkness ?? 3, mode);
    if (options.heatProtection !== false) intensity = limitIntensityForHeat(intensity, heat);
    const intensityChanged = intensity !== this.lastIntensity;
    if (intensityChanged) {
      await this.transport.writeControl(commands.setIntensity(intensity));
      this.lastIntensity = intensity;
    }
    const delay = startDelayMs(heat, intensityChanged);
    if (delay) await sleep(delay);

    const chunkSize = options.chunkSize ?? this.chunkSize;
    const chunkDelayMs = options.chunkDelayMs ?? this.chunkDelayMs;
    this.log(
      `Printing ${String(lines)} lines (${mode}, intensity 0x${intensity.toString(16)}) · ` +
        `${String(data.length)} B as ${String(chunkSize)} B writes every ${String(chunkDelayMs)} ms`,
    );
    const ack = await this.request(
      commands.printRequest(lines, mode, job.labelMode),
      [Command.Print],
      this.responseTimeoutMs,
    );
    // Some firmwares acknowledge with a bare `22 21 A9 00 00 00`, i.e. no status byte.
    if (!ack || (ack.payload[0] ?? 0x00) !== 0x00) {
      throw new PrinterError(
        `Printer rejected the job (${ack ? toHex(ack.payload) : 'no reply'})`,
        'rejected',
      );
    }
    this.log(`${this.elapsed()} Printer accepted the job`);

    const sendStartedAt = performance.now();
    let writes = 0;
    let writeMs = 0;
    let slowestWriteMs = 0;
    let probe: Promise<void> | null = null;
    let nextProbeAt = sendStartedAt + PROBE_INTERVAL_MS.beforeStart;
    this.jobLines = { sent: 0, total: lines };
    for (let offset = 0; offset < data.length; offset += chunkSize) {
      if (this.paused) await this.waitForResume(options.signal);
      if (options.signal?.aborted) throw await this.cancelJob();
      // Status replies to the probes below can report a problem mid-transfer.
      if (this.status && !this.status.ok) {
        const fault = this.status.error;
        await this.cancelJob();
        throw new PrinterError(describeError(fault), fault ?? 'unknown');
      }
      const writeStartedAt = performance.now();
      await this.transport.writeData(data.subarray(offset, offset + chunkSize));
      // A write that returns instantly at any rate means the host applies no backpressure.
      const took = performance.now() - writeStartedAt;
      writes++;
      writeMs += took;
      slowestWriteMs = Math.max(slowestWriteMs, took);
      const sent = Math.min(offset + chunkSize, data.length);
      this.jobLines.sent = Math.floor(sent / bytesPerLine);
      options.onProgress?.(sent, data.length);
      if (!probe && performance.now() >= nextProbeAt) {
        probe = this.probeStatus().finally(() => {
          probe = null;
          const started = this.jobState !== null && this.jobState !== 'standby';
          nextProbeAt = performance.now() + PROBE_INTERVAL_MS[started ? 'printing' : 'beforeStart'];
        });
      }
      if (chunkDelayMs) await sleep(chunkDelayMs);
    }
    const sendMs = Math.max(performance.now() - sendStartedAt, 0.001);
    this.log(
      `${this.elapsed()} Sent ${String(data.length)} B in ${seconds(sendMs)} ` +
        `(${(data.length / sendMs).toFixed(1)} kB/s, a write every ${(sendMs / writes).toFixed(1)} ms; ` +
        `write calls took ${(writeMs / writes).toFixed(1)} ms avg, ${slowestWriteMs.toFixed(1)} ms max)`,
    );
    await this.transport.writeControl(commands.flush());
    this.jobEnd = { done: false };
    const how = await this.waitForCompletion(lines, options.signal);
    this.log(`${this.elapsed()} Print finished (${how})`);
  }

  /**
   * The printer keeps printing long after the last byte arrives, and some firmwares send
   * nothing meanwhile, so ask. Done = it has reported printing and then standby. If it stops
   * answering, assume it's done once it has been quiet for a while.
   */
  private async waitForCompletion(lines: number, signal?: AbortSignal): Promise<string> {
    const deadline = Date.now() + 15_000 + (lines / 10) * 1000;
    const startedAt = performance.now();
    let lastReplyAt = startedAt;
    let started = false;
    while (Date.now() < deadline) {
      if (signal?.aborted) throw await this.cancelJob();
      if (this.jobEnd?.done) return 'printer reported done';
      const packet = await this.request(
        commands.getStatus(),
        [Command.GetStatus, Command.PrintComplete],
        STATUS_REPLY_TIMEOUT_MS,
        false,
      );
      if (signal?.aborted) throw await this.cancelJob();
      if (this.jobEnd?.done) return 'printer reported done';
      const status = packet && parseStatus(packet.payload);
      const now = performance.now();
      if (status) {
        lastReplyAt = now;
        if (!status.ok) {
          throw new PrinterError(describeError(status.error), status.error ?? 'unknown');
        }
        if (status.state !== 'standby') started = true;
        else if (started) return 'printer reported standby';
        else if (now - startedAt >= COMPLETION_START_MS) return 'printer never reported printing';
      } else if (now - lastReplyAt >= COMPLETION_QUIET_MS) {
        return `no status for ${seconds(now - lastReplyAt)}`;
      }
      await sleep(this.statusPollMs, signal);
    }
    return 'timed out waiting for the printer';
  }

  /** Tells the printer to drop the job; returns the error to throw. */
  private async cancelJob(): Promise<PrinterError> {
    await this.transport.writeControl(commands.cancel()).catch(() => undefined);
    return new PrinterError('Print cancelled', 'aborted');
  }

  /**
   * Asks for status mid-transfer and logs the round trip. The request queues behind the data
   * already written, so a slow reply means data is backing up on its way to the printer.
   */
  private async probeStatus(): Promise<void> {
    const sentAt = performance.now();
    try {
      const packet = await this.request(
        commands.getStatus(),
        [Command.GetStatus],
        STATUS_REPLY_TIMEOUT_MS,
        false,
      );
      if (!this.busy) return; // the job ended (cancelled or failed) while waiting
      const status = packet && parseStatus(packet.payload);
      this.log(
        status
          ? `${this.elapsed()} Status reply in ${(performance.now() - sentAt).toFixed(0)} ms (${status.state})`
          : `${this.elapsed()} No status reply within ${seconds(STATUS_REPLY_TIMEOUT_MS)}`,
      );
    } catch {
      // A disconnect or cancel is reported by the transfer itself.
    }
  }

  /** Resolves when the printer resumes or the job is cancelled; rejects on timeout or disconnect. */
  private waitForResume(signal?: AbortSignal): Promise<void> {
    return new Promise<void>((resolve, reject) => {
      if (signal?.aborted) {
        resolve();
        return;
      }
      const settle = (error?: Error): void => {
        clearTimeout(timer);
        signal?.removeEventListener('abort', onAbort);
        this.resumeWaiters = this.resumeWaiters.filter((w) => w !== waiter);
        if (error) reject(error);
        else resolve();
      };
      const onAbort = (): void => {
        settle();
      };
      const waiter = {
        resolve: () => {
          settle();
        },
        reject: (error: Error) => {
          settle(error);
        },
      };
      const timer = setTimeout(() => {
        settle(new PrinterError('Printer did not resume after pausing', 'timeout'));
      }, FLOW_RESUME_TIMEOUT_MS);
      signal?.addEventListener('abort', onAbort);
      this.resumeWaiters.push(waiter);
    });
  }

  /** Sends a control packet and waits for the reply, listening before sending so a fast reply isn't missed. */
  private async request(
    packet: Uint8Array,
    replies: number[],
    timeoutMs: number,
    required = true,
  ): Promise<DecodedPacket | null> {
    const replied = this.waitFor(replies, timeoutMs, required);
    try {
      await this.transport.writeControl(packet);
    } catch (error) {
      replied.catch(() => undefined); // a disconnect may still reject the abandoned waiter
      throw error;
    }
    return replied;
  }

  private waitFor(
    expected: number[],
    timeoutMs: number,
    required = true,
  ): Promise<DecodedPacket | null> {
    return new Promise<DecodedPacket | null>((resolve, reject) => {
      const waiter: Waiter = {
        commands: expected,
        resolve,
        reject,
        timer: setTimeout(() => {
          this.waiters.delete(waiter);
          if (required) {
            reject(
              new PrinterError(
                `Timed out waiting for 0x${(expected[0] ?? 0).toString(16)}`,
                'timeout',
              ),
            );
          } else {
            resolve(null);
          }
        }, timeoutMs),
      };
      this.waiters.add(waiter);
    });
  }

  private handleNotification = (data: Uint8Array): void => {
    const flow = flowControlSignal(data);
    if (flow) {
      this.paused = flow === 'pause';
      let pausedFor = '';
      if (this.paused) {
        this.pausedAt ??= performance.now();
      } else if (this.pausedAt !== null) {
        pausedFor = ` after ${seconds(performance.now() - this.pausedAt)}`;
        this.pausedAt = null;
      }
      this.log(`${this.busy ? `${this.elapsed()} ` : ''}Flow control: ${flow}${pausedFor}`);
      if (!this.paused) for (const waiter of [...this.resumeWaiters]) waiter.resolve();
      return;
    }

    const packet = decodePacket(data);
    if (!packet) {
      this.log(`Unrecognized notification: ${toHex(data)}`);
      return;
    }
    const { command, payload } = packet;
    // Anything else the printer volunteers during a job may be how it signals progress.
    if (this.busy && command !== Command.GetStatus && command !== Command.Print) {
      this.log(
        `${this.elapsed()} Printer sent 0x${command.toString(16)}: ${toHex(payload) || '(no payload)'}`,
      );
    }

    switch (command) {
      case Command.GetStatus: {
        const status = parseStatus(payload);
        if (status) {
          this.status = status;
          this.emit('status', status);
          if (this.busy) {
            // The first frame of a job is the pre-print check; log changes after that.
            if (this.jobState !== null && status.state !== this.jobState) {
              const { sent, total } = this.jobLines;
              const progress =
                sent < total ? ` (${String(sent)} of ${String(total)} lines sent)` : '';
              this.log(`${this.elapsed()} Printer state: ${status.state}${progress}`);
            }
            this.jobState = status.state;
          }
        }
        break;
      }
      case Command.GetVersion: {
        const firmware = new TextDecoder().decode(payload).replace(/\0+$/, '').trim();
        if (firmware) {
          this.info = { firmware, headType: headTypeFromFirmware(firmware) };
          this.emit('info', this.info);
          this.log(`Firmware ${firmware}`);
        }
        break;
      }
      case Command.PrintComplete:
        // Firmware 1.9.3.1.2 sends AA on its own once the print and its paper feed are done.
        if (this.busy && this.jobEnd) this.jobEnd.done = true;
        break;
      case Command.SignChallenge:
        void this.answerSignChallenge(payload);
        break;
      case Command.StatusPollRequest:
        // The vendor app answers with a zero-length paper move, which elicits status.
        setTimeout(() => {
          void this.transport.writeControl(commands.feed(0)).catch(() => undefined);
        }, 700);
        break;
    }

    for (const waiter of this.waiters) {
      if (!waiter.commands.includes(command)) continue;
      clearTimeout(waiter.timer);
      this.waiters.delete(waiter);
      waiter.resolve(packet);
    }
  };

  private async answerSignChallenge(payload: Uint8Array): Promise<void> {
    if (payload.length < 10) {
      this.log('Ignoring malformed signing challenge');
      return;
    }
    try {
      await this.transport.writeControl(await buildSignResponse(payload.subarray(0, 10)));
      this.log('Answered signing challenge');
    } catch (error) {
      this.log(`Signing reply failed: ${describeThrown(error)}`);
    }
  }

  private handleDisconnect = (): void => {
    this.paused = false;
    this.pausedAt = null;
    this.lastIntensity = null;
    const error = new PrinterError('Printer disconnected', 'disconnected');
    this.rejectWaiters(error);
    for (const waiter of [...this.resumeWaiters]) waiter.reject(error);
    this.log('Disconnected');
    this.emit('disconnect', undefined);
  };

  private rejectWaiters(error: Error): void {
    for (const waiter of this.waiters) {
      clearTimeout(waiter.timer);
      waiter.reject(error);
    }
    this.waiters.clear();
  }

  private emit<K extends keyof Events>(event: K, value: Events[K]): void {
    for (const listener of this.listeners.get(event) ?? []) {
      (listener as (value: Events[K]) => void)(value);
    }
  }

  private log(message: string): void {
    this.emit('log', message);
  }

  /** Time since the current job started, e.g. "+1.25 s". */
  private elapsed(): string {
    return `+${seconds(performance.now() - this.jobStartedAt)}`;
  }
}

function padLines(data: Uint8Array, bytesPerLine: number, minLines: number): Uint8Array {
  const minBytes = bytesPerLine * minLines;
  if (data.length >= minBytes) return data;
  const padded = new Uint8Array(minBytes);
  padded.set(data);
  return padded;
}

function describeError(error: PrinterFault | null): string {
  switch (error) {
    case 'no-paper':
      return 'The printer is out of paper (or the lid is open)';
    case 'overheated':
      return 'The print head is overheated; let it cool down';
    case 'low-battery':
      return 'The printer battery is too low';
    default:
      return 'The printer reported an error';
  }
}

function describeThrown(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function seconds(ms: number): string {
  return `${(ms / 1000).toFixed(2)} s`;
}

/** Resolves after `ms`, or as soon as `signal` aborts. */
function sleep(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise<void>((resolve) => {
    if (signal?.aborted) {
      resolve();
      return;
    }
    const done = (): void => {
      clearTimeout(timer);
      signal?.removeEventListener('abort', done);
      resolve();
    };
    const timer = setTimeout(done, ms);
    signal?.addEventListener('abort', done);
  });
}
