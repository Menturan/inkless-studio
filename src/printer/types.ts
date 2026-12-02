/**
 * Contract for the printer layer. The app talks only to `PrinterDriver` and
 * `PrinterConnection`; each printer model is one driver (only MXW01 today) and each runtime
 * link is one `Transport` (Web Bluetooth, or the simulated printer in dev and tests).
 *
 * The app composes the whole job (copies, sticker gaps, calibration offset) into a single
 * `Raster` before printing; drivers never see documents or labels.
 */
import type { PrintMode, Raster } from '../raster/types';

/** The byte pipe to one printer. Shape follows mrinalghosh/thermo's `Transport` (MIT). */
export interface Transport {
  /** Device name as advertised, if known. */
  readonly name: string | undefined;
  readonly connected: boolean;
  /** GATT characteristics found on the device (lower-case 16-bit hex, e.g. "ae03"). */
  readonly characteristics: readonly string[];
  connect(): Promise<void>;
  disconnect(): Promise<void>;
  /** Write to the control characteristic. */
  writeControl(data: Uint8Array): Promise<void>;
  /**
   * Write to the bulk data characteristic (AE03). Not every printer has one; rejects with a
   * `PrinterError` ('unsupported') when the device doesn't expose it.
   */
  writeData(data: Uint8Array): Promise<void>;
  /** Subscribe to notifications. Returns an unsubscribe function. */
  onNotify(listener: (data: Uint8Array) => void): () => void;
  onDisconnect(listener: () => void): () => void;
}

/** What a printer model can do; the UI hides what isn't supported. */
export interface PrinterCapabilities {
  /** Printable width in dots (MXW01: 384). */
  widthDots: number;
  /** Dots per millimetre along both axes (MXW01: 8). */
  dotsPerMm: number;
  modes: readonly PrintMode[];
  /** Number of darkness steps offered (MXW01: 5). */
  darknessLevels: number;
  canFeed: boolean;
  canRetract: boolean;
  reportsBattery: boolean;
  reportsTemperature: boolean;
  /** The printer has a label (gap) mode; on MXW01 it is experimental and untested. */
  labelMode: boolean;
}

/** Problems the printer itself reports. */
export type PrinterFault = 'no-paper' | 'overheated' | 'low-battery' | 'unknown';

/** Why an operation failed. */
export type PrinterFailure =
  PrinterFault | 'busy' | 'rejected' | 'timeout' | 'disconnected' | 'aborted' | 'unsupported';

export class PrinterError extends Error {
  readonly reason: PrinterFailure;

  constructor(message: string, reason: PrinterFailure) {
    super(message);
    this.name = 'PrinterError';
    this.reason = reason;
  }
}

export interface PrinterStatus {
  activity: 'standby' | 'printing' | 'feeding' | 'retracting';
  /** 0 … 100, or null when the printer doesn't say (MXW01's scale is approximate). */
  batteryPercent: number | null;
  temperatureC: number | null;
  /** null = everything fine. */
  fault: PrinterFault | null;
}

export interface PrintRequest {
  raster: Raster;
  /** 1 … `capabilities.darknessLevels`. */
  darkness: number;
  /** Lower the intensity when the head is hot, like the vendor app. Default true. */
  heatProtection?: boolean;
  /** Use the printer's label mode if it has one. Default false. */
  labelMode?: boolean;
  signal?: AbortSignal;
  /** 0 … 1, how much of the job has been sent. */
  onProgress?: (fraction: number) => void;
}

export interface PrinterConnectionEvents {
  status: PrinterStatus;
  /** A line for the activity log (Settings → Diagnostics). */
  log: string;
  disconnect: undefined;
}

/** A connected printer. Created by `PrinterDriver.connect`. */
export interface PrinterConnection {
  readonly driverId: string;
  readonly name: string | undefined;
  readonly capabilities: PrinterCapabilities;
  readonly firmware: string | null;
  /**
   * True unless this exact model has been verified on real hardware (only the MXW01 so far).
   * The UI labels experimental printers so people know what to expect.
   */
  readonly experimental: boolean;
  /** Latest known status, or null before the first reply. */
  readonly status: PrinterStatus | null;
  readonly printing: boolean;
  on<K extends keyof PrinterConnectionEvents>(
    event: K,
    listener: (value: PrinterConnectionEvents[K]) => void,
  ): () => void;
  getStatus(): Promise<PrinterStatus>;
  /** Resolves when the printer has physically finished. Rejects with `PrinterError`. */
  print(request: PrintRequest): Promise<void>;
  /** Move paper forward by `dots` lines. */
  feed(dots: number): Promise<void>;
  /** Move paper backward by `dots` lines (if `capabilities.canRetract`). */
  retract(dots: number): Promise<void>;
  disconnect(): Promise<void>;
}

/** One printer model. */
export interface PrinterDriver {
  /** Stable id, stored in settings (e.g. "mxw01"). */
  readonly id: string;
  readonly displayName: string;
  readonly capabilities: PrinterCapabilities;
  /** GATT service UUIDs to request access to (Web Bluetooth `optionalServices`/`filters`). */
  readonly bluetoothServices: readonly string[];
  /**
   * Advertised name prefixes for the browser's device chooser. Needed because some printers
   * (the MXW01 among them) don't advertise their service UUID, so a service filter alone finds
   * nothing.
   */
  readonly bluetoothNamePrefixes: readonly string[];
  /**
   * Characteristics (lower-case 16-bit hex) this driver needs. A device lacking any of them is
   * never probed by this driver.
   */
  readonly requiredCharacteristics: readonly string[];
  /**
   * Ask a connected device, in this driver's own protocol, whether it speaks it: send a
   * harmless status request and resolve true only if a reply in this protocol arrives in time.
   * Names and characteristics are not reliable (the same advertised name exists in both cat
   * printer protocol families, and some classic printers expose AE03 too), so only an answer
   * counts. Never prints or moves paper; must leave no listeners behind.
   */
  probe(transport: Transport): Promise<boolean>;
  connect(transport: Transport): Promise<PrinterConnection>;
}
