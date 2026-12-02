import {
  PrinterError,
  type PrinterCapabilities,
  type PrinterConnection,
  type PrinterConnectionEvents,
  type PrinterFault,
  type PrinterStatus,
  type PrintRequest,
  type Transport,
} from '../types';
import { commands } from './commands';
import {
  BYTES_PER_LINE,
  Command,
  FLOW_PAUSE,
  FLOW_READY,
  PRINT_WIDTH,
  SPEED_FEED,
} from './constants';
import { darknessSettings } from './density';
import { profileFor, type ModelProfile } from './models';
import { FrameDecoder, toHex, type Frame } from './packet';
import { parseStatus } from './status';

export interface ClassicPrinterOptions {
  /** How long to wait for a status reply. Default 2000 ms. */
  statusTimeoutMs?: number;
  /** Longest flow-control pause before the job fails. Default 10 s. */
  maxPauseMs?: number;
  /** How long to wait for the "done" signal after the last row. Default 20 s. */
  completionTimeoutMs?: number;
}

const FAULT_MESSAGES: Record<PrinterFault, string> = {
  'no-paper': 'Out of paper',
  overheated: 'Print head overheated',
  'low-battery': 'Battery low',
  unknown: 'The printer reported a problem',
};

type Listener<K extends keyof PrinterConnectionEvents> = (
  value: PrinterConnectionEvents[K],
) => void;

interface Waiter {
  matches: (frame: Frame) => boolean;
  resolve: (frame: Frame | null) => void;
  timer: ReturnType<typeof setTimeout>;
}

/** A connected classic cat printer. Everything it rejects with is a `PrinterError`. */
export class ClassicPrinter implements PrinterConnection {
  readonly driverId = 'classic';
  readonly capabilities: PrinterCapabilities;
  readonly firmware = null;
  /** No classic model has been tried on real hardware. */
  readonly experimental = true;
  status: PrinterStatus | null = null;
  printing = false;

  private readonly transport: Transport;
  private readonly profile: ModelProfile;
  private readonly statusTimeoutMs: number;
  private readonly maxPauseMs: number;
  private readonly completionTimeoutMs: number;
  private readonly decoder = new FrameDecoder();
  private readonly listeners = {
    status: new Set<Listener<'status'>>(),
    log: new Set<Listener<'log'>>(),
    disconnect: new Set<Listener<'disconnect'>>(),
  };
  private readonly waiters = new Set<Waiter>();
  private readonly unsubscribe: (() => void)[] = [];
  private paused = false;
  private resumeWaiters = new Set<() => void>();

  constructor(
    transport: Transport,
    capabilities: PrinterCapabilities,
    options: ClassicPrinterOptions = {},
  ) {
    this.transport = transport;
    this.capabilities = capabilities;
    this.profile = profileFor(transport.name);
    this.statusTimeoutMs = options.statusTimeoutMs ?? 2000;
    this.maxPauseMs = options.maxPauseMs ?? 10_000;
    this.completionTimeoutMs = options.completionTimeoutMs ?? 20_000;
  }

  get name(): string | undefined {
    return this.transport.name;
  }

  /** Subscribe and ask for the first status. Safe to call on an open link. */
  async connect(): Promise<void> {
    for (const off of this.unsubscribe.splice(0)) off();
    this.decoder.reset();
    this.paused = false;
    this.unsubscribe.push(
      this.transport.onNotify(this.handleNotification),
      this.transport.onDisconnect(this.handleDisconnect),
    );
    await this.transport.connect();
    this.log(`Connected to ${this.transport.name ?? 'printer'} (classic protocol, experimental)`);
    await this.getStatus().catch(() => {
      this.log('Status unavailable');
    });
  }

  on<K extends keyof PrinterConnectionEvents>(event: K, listener: Listener<K>): () => void {
    const set = this.listeners[event] as Set<Listener<K>>;
    set.add(listener);
    return () => set.delete(listener);
  }

  async getStatus(): Promise<PrinterStatus> {
    const frame = await this.guard(() =>
      this.request(commands.getStatus(), (f) => f.command === Command.GetStatus),
    );
    const status = frame && parseStatus(frame.payload);
    if (!status) throw new PrinterError('The printer did not report its status', 'timeout');
    return status;
  }

  async print(request: PrintRequest): Promise<void> {
    const { raster } = request;
    if (raster.width !== PRINT_WIDTH || raster.mode !== '1bpp') {
      throw new PrinterError('This printer prints 1-bit rasters 384 dots wide', 'unsupported');
    }
    if (raster.data.length === 0 || raster.data.length % BYTES_PER_LINE !== 0) {
      throw new PrinterError('Invalid print job', 'unsupported');
    }
    const darkness = darknessSettings(request.darkness);
    if (!darkness) {
      throw new PrinterError(`Darkness ${String(request.darkness)} is out of range`, 'unsupported');
    }
    if (this.printing) throw new PrinterError('A print job is already running', 'busy');
    this.printing = true;
    try {
      await this.guard(() => this.runJob(raster.data, darkness, request));
    } finally {
      this.printing = false;
    }
  }

  async feed(dots: number): Promise<void> {
    if (this.printing) throw new PrinterError("Can't move paper while printing", 'busy');
    await this.guard(async () => {
      await this.send(commands.setSpeed(8));
      if (this.profile.feedWithBlankRows) await this.sendBlankRows(dots);
      else await this.send(commands.feed(dots));
    });
  }

  retract(): Promise<void> {
    return Promise.reject(
      new PrinterError("This printer can't move paper backwards", 'unsupported'),
    );
  }

  async disconnect(): Promise<void> {
    for (const off of this.unsubscribe.splice(0)) off();
    this.settleWaiters();
    await this.transport.disconnect();
  }

  private async runJob(
    data: Uint8Array,
    darkness: { energy: number; speed: number },
    request: PrintRequest,
  ): Promise<void> {
    const { signal } = request;
    const before = await this.request(commands.getStatus(), (f) => f.command === Command.GetStatus);
    const status = before && parseStatus(before.payload);
    if (!status) this.log('No status before printing; trying anyway');
    else if (status.fault) throw new PrinterError(FAULT_MESSAGES[status.fault], status.fault);

    const rows = data.length / BYTES_PER_LINE;
    this.log(
      `Printing ${String(rows)} rows (energy ${String(darkness.energy)}, speed ` +
        `${String(darkness.speed)}, ${this.profile.feedWithBlankRows ? 'blank-row' : 'native'} feed)`,
    );
    this.paused = false;
    await this.send(commands.startJob(this.profile.newStartPacket));
    await this.send(commands.setQuality());
    await this.send(commands.latticeStart());
    await this.send(commands.setEnergy(darkness.energy));
    await this.send(commands.setImageMode());
    await this.send(commands.setSpeed(darkness.speed));
    await this.send(commands.applySettings());

    for (let row = 0; row < rows; row++) {
      if (this.isPaused()) await this.waitForResume(signal);
      if (signal?.aborted) throw await this.abortJob();
      const offset = row * BYTES_PER_LINE;
      await this.send(commands.drawRow(data.subarray(offset, offset + BYTES_PER_LINE)));
      request.onProgress?.((row + 1) / rows);
      await sleep(this.profile.rowDelayMs, signal);
    }
    if (signal?.aborted) throw await this.abortJob();

    // Listen for the end before asking, so a fast reply can't slip past.
    const done = this.waitFor(
      (f) =>
        (f.command === Command.FlowControl && f.payload[0] === FLOW_READY) ||
        f.command === Command.GetStatus,
      this.completionTimeoutMs,
    );
    await this.send(commands.setSpeed(SPEED_FEED));
    await this.send(commands.latticeEnd());
    await this.send(commands.getStatus());
    const end = await done;
    if (!this.transport.connected) {
      throw new PrinterError('The printer disconnected', 'disconnected');
    }
    if (!end) {
      this.log('No "done" signal from the printer; assuming the job finished');
      return;
    }
    if (end.command === Command.GetStatus) {
      const after = parseStatus(end.payload);
      if (after?.fault) throw new PrinterError(FAULT_MESSAGES[after.fault], after.fault);
    }
    this.log('Print finished');
  }

  private async sendBlankRows(count: number): Promise<void> {
    const blank = new Uint8Array(BYTES_PER_LINE);
    for (let row = 0; row < count; row++) {
      await this.send(commands.drawRow(blank));
      await sleep(this.profile.rowDelayMs);
    }
  }

  /** Close the job on the printer (best effort) and return the error to throw. */
  private async abortJob(): Promise<PrinterError> {
    await this.send(commands.latticeEnd()).catch(() => undefined);
    await this.send(commands.getStatus()).catch(() => undefined);
    return new PrinterError('Print cancelled', 'aborted');
  }

  private async waitForResume(signal: AbortSignal | undefined): Promise<void> {
    this.log('Printer asked to pause');
    const resumed = await new Promise<boolean>((resolve) => {
      const finish = (value: boolean) => {
        clearTimeout(timer);
        this.resumeWaiters.delete(onResume);
        signal?.removeEventListener('abort', onAbort);
        resolve(value);
      };
      const onResume = () => {
        finish(true);
      };
      const onAbort = () => {
        finish(true);
      };
      const timer = setTimeout(() => {
        finish(false);
      }, this.maxPauseMs);
      this.resumeWaiters.add(onResume);
      signal?.addEventListener('abort', onAbort);
    });
    if (!resumed) throw new PrinterError('The printer stopped accepting data', 'timeout');
  }

  /** A method, so the check reads the flag the notification handler may have changed. */
  private isPaused(): boolean {
    return this.paused;
  }

  private send(packet: Uint8Array): Promise<void> {
    return this.transport.writeControl(packet);
  }

  /** Write `packet` and wait for the first frame matching `matches`; null on timeout. */
  private async request(
    packet: Uint8Array,
    matches: (frame: Frame) => boolean,
  ): Promise<Frame | null> {
    const reply = this.waitFor(matches, this.statusTimeoutMs);
    await this.send(packet);
    return reply;
  }

  private waitFor(matches: (frame: Frame) => boolean, timeoutMs: number): Promise<Frame | null> {
    return new Promise((resolve) => {
      const waiter: Waiter = {
        matches,
        resolve,
        timer: setTimeout(() => {
          this.waiters.delete(waiter);
          resolve(null);
        }, timeoutMs),
      };
      this.waiters.add(waiter);
    });
  }

  private settleWaiters(): void {
    for (const waiter of this.waiters) {
      clearTimeout(waiter.timer);
      waiter.resolve(null);
    }
    this.waiters.clear();
  }

  private handleNotification = (data: Uint8Array): void => {
    for (const frame of this.decoder.push(data)) {
      if (frame.command === Command.FlowControl) {
        if (frame.payload[0] === FLOW_PAUSE) this.paused = true;
        else if (frame.payload[0] === FLOW_READY) {
          this.paused = false;
          for (const resume of [...this.resumeWaiters]) resume();
        }
      } else if (frame.command === Command.GetStatus) {
        const status = parseStatus(frame.payload);
        if (status) {
          this.status = status;
          for (const listener of this.listeners.status) listener(status);
        }
      } else {
        this.log(`Printer sent ${toHex(frame.payload)} (command 0x${frame.command.toString(16)})`);
      }
      for (const waiter of [...this.waiters]) {
        if (!waiter.matches(frame)) continue;
        clearTimeout(waiter.timer);
        this.waiters.delete(waiter);
        waiter.resolve(frame);
      }
    }
  };

  private handleDisconnect = (): void => {
    this.settleWaiters();
    for (const resume of [...this.resumeWaiters]) resume();
    this.log('Disconnected');
    for (const listener of this.listeners.disconnect) listener(undefined);
  };

  private log(line: string): void {
    for (const listener of this.listeners.log) listener(line);
  }

  /** Everything that leaves this class is a `PrinterError`. */
  private async guard<T>(action: () => Promise<T>): Promise<T> {
    try {
      return await action();
    } catch (error) {
      if (!this.transport.connected) {
        throw new PrinterError('The printer disconnected', 'disconnected');
      }
      if (error instanceof PrinterError) throw error;
      throw new PrinterError('Communication with the printer failed', 'rejected');
    }
  }
}

function sleep(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve) => {
    if (signal?.aborted || ms <= 0) {
      resolve();
      return;
    }
    const done = () => {
      clearTimeout(timer);
      signal?.removeEventListener('abort', done);
      resolve();
    };
    const timer = setTimeout(done, ms);
    signal?.addEventListener('abort', done);
  });
}
