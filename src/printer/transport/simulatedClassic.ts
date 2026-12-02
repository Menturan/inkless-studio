import { encodePacket, FrameDecoder } from '../classic/packet';
import { Command, FLOW_PAUSE, FLOW_READY, LATTICE_END } from '../classic/constants';
import { PrinterError, type Transport } from '../types';

export interface SimulatedClassicFaults {
  noPaper: boolean;
  coverOpen: boolean;
  overheated: boolean;
  lowBattery: boolean;
}

export interface SimulatedClassicOptions {
  /** Advertised name. Default "GB02". */
  name?: string;
  /** Also expose AE03, like some MX10 units do. */
  withDataCharacteristic?: boolean;
  faults?: Partial<SimulatedClassicFaults>;
  /** Send the pause frame after this many rows… */
  flowControlPauseAfterRows?: number;
  /** …and the ready frame this long afterwards. Default 20 ms. */
  flowControlResumeDelayMs?: number;
  /** Send a ready frame when a job ends. Default true; some models (SC03h) never do. */
  sendsDoneSignal?: boolean;
  /** Answer nothing at all, like a printer of the other protocol family. */
  silent?: boolean;
}

const NOTIFY_DELAY_MS = 1;
const DONE_DELAY_MS = 30;

/** An in-memory classic ("51 78") cat printer for tests. */
export class SimulatedClassicTransport implements Transport {
  readonly name: string | undefined;
  readonly characteristics: readonly string[];
  connected = false;

  /** Every command id received, in order (the 0x12 start prefix is recorded as 0x12). */
  readonly commands: number[] = [];
  /** Raster rows received with A2, in order. */
  readonly rows: Uint8Array[] = [];
  readonly energies: number[] = [];
  readonly speeds: number[] = [];
  readonly fed: number[] = [];

  private readonly options: SimulatedClassicOptions;
  private faults: SimulatedClassicFaults;
  private readonly decoder = new FrameDecoder();
  private notifyListeners = new Set<(data: Uint8Array) => void>();
  private disconnectListeners = new Set<() => void>();
  private rowsSincePause = 0;
  private paused = false;
  private jobEnded = false;
  private silent: boolean;

  constructor(options: SimulatedClassicOptions = {}) {
    this.options = options;
    this.name = options.name ?? 'GB02';
    this.silent = options.silent ?? false;
    this.characteristics = options.withDataCharacteristic
      ? ['ae01', 'ae02', 'ae03', 'ae04', 'ae05', 'ae10']
      : ['ae01', 'ae02', 'ae04', 'ae05', 'ae10'];
    this.faults = {
      noPaper: false,
      coverOpen: false,
      overheated: false,
      lowBattery: false,
      ...options.faults,
    };
  }

  setFault(faults: Partial<SimulatedClassicFaults>): void {
    this.faults = { ...this.faults, ...faults };
  }

  /** Stop (or resume) answering anything, e.g. to lose the end of a job. */
  setSilent(silent: boolean): void {
    this.silent = silent;
  }

  connect(): Promise<void> {
    this.connected = true;
    return Promise.resolve();
  }

  disconnect(): Promise<void> {
    this.drop();
    return Promise.resolve();
  }

  /** The link drops on its own. */
  drop(): void {
    if (!this.connected) return;
    this.connected = false;
    for (const listener of this.disconnectListeners) listener();
  }

  writeControl(data: Uint8Array): Promise<void> {
    if (!this.connected) {
      return Promise.reject(new PrinterError('Printer is not connected', 'disconnected'));
    }
    if (data[0] === 0x12) this.commands.push(0x12);
    for (const frame of this.decoder.push(data)) this.handle(frame.command, frame.payload);
    return Promise.resolve();
  }

  writeData(): Promise<void> {
    return Promise.reject(new PrinterError('This printer has no data channel', 'unsupported'));
  }

  onNotify(listener: (data: Uint8Array) => void): () => void {
    this.notifyListeners.add(listener);
    return () => this.notifyListeners.delete(listener);
  }

  onDisconnect(listener: () => void): () => void {
    this.disconnectListeners.add(listener);
    return () => this.disconnectListeners.delete(listener);
  }

  private handle(command: number, payload: Uint8Array): void {
    this.commands.push(command);
    switch (command) {
      case Command.GetStatus:
        this.notify(encodeReply(Command.GetStatus, [this.flags(), 0x00, 0x00]));
        if (this.jobEnded) {
          this.jobEnded = false;
          if (this.options.sendsDoneSignal ?? true) {
            this.notify(encodeReply(Command.FlowControl, [FLOW_READY]), DONE_DELAY_MS);
          }
        }
        break;
      case Command.SetEnergy:
        this.energies.push((payload[0] ?? 0) | ((payload[1] ?? 0) << 8));
        break;
      case Command.SetSpeed:
        this.speeds.push(payload[0] ?? 0);
        break;
      case Command.Feed:
        this.fed.push((payload[0] ?? 0) | ((payload[1] ?? 0) << 8));
        break;
      case Command.Lattice:
        if (payload.every((byte, index) => byte === LATTICE_END[index])) this.jobEnded = true;
        break;
      case Command.DrawRow:
        this.acceptRow(payload);
        break;
    }
  }

  private acceptRow(row: Uint8Array): void {
    if (this.paused) throw new Error('Row received while the printer asked to pause');
    this.rows.push(row.slice());
    const after = this.options.flowControlPauseAfterRows;
    if (after === undefined) return;
    this.rowsSincePause++;
    if (this.rowsSincePause < after) return;
    this.rowsSincePause = 0;
    this.paused = true;
    this.notify(encodeReply(Command.FlowControl, [FLOW_PAUSE]), 0);
    setTimeout(() => {
      this.paused = false;
      this.notify(encodeReply(Command.FlowControl, [FLOW_READY]), 0);
    }, this.options.flowControlResumeDelayMs ?? 20);
  }

  private flags(): number {
    const { noPaper, coverOpen, overheated, lowBattery } = this.faults;
    return (
      (noPaper ? 0x01 : 0) |
      (coverOpen ? 0x02 : 0) |
      (overheated ? 0x04 : 0) |
      (lowBattery ? 0x08 : 0)
    );
  }

  /** Deliver a notification; a delay of 0 delivers it synchronously (like a flow-control burst). */
  private notify(data: Uint8Array, delayMs = NOTIFY_DELAY_MS): void {
    if (this.silent) return;
    const deliver = () => {
      if (!this.connected) return;
      for (const listener of this.notifyListeners) listener(data);
    };
    if (delayMs === 0) deliver();
    else setTimeout(deliver, delayMs);
  }
}

/** A frame from the printer: like a command frame, but with type byte 01. */
function encodeReply(command: number, payload: number[]): Uint8Array {
  const frame = encodePacket(command, payload);
  frame[3] = 0x01;
  return frame;
}
