import {
  PrinterError,
  type PrinterCapabilities,
  type PrinterConnection,
  type PrinterConnectionEvents,
  type PrinterStatus,
  type PrintRequest,
  type Transport,
} from '../types';
import { PRINT_WIDTH } from './constants';
import type { DarknessLevel } from './density';
import { MXW01Printer, type PrinterOptions } from './printer';
import type { MXW01Status } from './status';

/** Map the MXW01's raw status to the printer-independent one. */
export function toPrinterStatus(status: MXW01Status): PrinterStatus {
  return {
    // An unrecognised state byte is treated as idle; the raw code stays in the activity log.
    activity: status.state === 'unknown' ? 'standby' : status.state,
    batteryPercent: Math.max(0, Math.min(100, Math.round(status.batteryLevel))),
    temperatureC: status.temperatureC,
    fault: status.error,
  };
}

function isDarknessLevel(value: number): value is DarknessLevel {
  return value === 1 || value === 2 || value === 3 || value === 4 || value === 5;
}

/** "MXW01" or "MXW01-xxxx" exactly; "MXW010" is a different (classic) printer. */
export function isVerifiedMXW01(name: string | undefined): boolean {
  return name !== undefined && (name === 'MXW01' || name.startsWith('MXW01-'));
}

/** `PrinterConnection` over an `MXW01Printer`. */
export class MXW01Connection implements PrinterConnection {
  readonly driverId = 'mxw01';
  readonly capabilities: PrinterCapabilities;
  private readonly printer: MXW01Printer;

  constructor(printer: MXW01Printer, capabilities: PrinterCapabilities) {
    this.printer = printer;
    this.capabilities = capabilities;
  }

  get name(): string | undefined {
    return this.printer.transport.name;
  }

  /** Only the MXW01 itself has been tried on real hardware; same-protocol relatives haven't. */
  get experimental(): boolean {
    return !isVerifiedMXW01(this.printer.transport.name);
  }

  get firmware(): string | null {
    return this.printer.info.firmware;
  }

  get status(): PrinterStatus | null {
    return this.printer.status ? toPrinterStatus(this.printer.status) : null;
  }

  get printing(): boolean {
    return this.printer.printing;
  }

  on<K extends keyof PrinterConnectionEvents>(
    event: K,
    listener: (value: PrinterConnectionEvents[K]) => void,
  ): () => void {
    switch (event) {
      case 'status':
        return this.printer.on('status', (status) => {
          (listener as (value: PrinterStatus) => void)(toPrinterStatus(status));
        });
      case 'log':
        return this.printer.on('log', listener as (value: string) => void);
      default:
        return this.printer.on('disconnect', listener as (value: undefined) => void);
    }
  }

  async getStatus(): Promise<PrinterStatus> {
    return toPrinterStatus(await this.guard(() => this.printer.getStatus()));
  }

  async print(request: PrintRequest): Promise<void> {
    const { raster } = request;
    if (raster.width !== PRINT_WIDTH) {
      throw new PrinterError(
        `Raster is ${String(raster.width)} dots wide, the printer needs ${String(PRINT_WIDTH)}`,
        'unsupported',
      );
    }
    const { darkness } = request;
    if (!isDarknessLevel(darkness)) {
      throw new PrinterError(`Darkness ${String(darkness)} is out of range`, 'unsupported');
    }
    const { onProgress } = request;
    await this.guard(() =>
      this.printer.print(
        {
          mode: raster.mode,
          data: raster.data,
          // Label mode (A9 mode byte 01) is experimental and untested; commands.ts only
          // honours it for 1bpp jobs.
          labelMode: request.labelMode === true && raster.mode === '1bpp',
        },
        {
          darkness,
          heatProtection: request.heatProtection ?? true,
          signal: request.signal,
          onProgress: onProgress
            ? (sent, total) => {
                onProgress(sent / total);
              }
            : undefined,
        },
      ),
    );
  }

  feed(dots: number): Promise<void> {
    return this.guard(() => this.printer.feed(dots));
  }

  retract(dots: number): Promise<void> {
    return this.guard(() => this.printer.retract(dots));
  }

  disconnect(): Promise<void> {
    return this.printer.disconnect();
  }

  /** Everything that leaves this class is a `PrinterError`. */
  private async guard<T>(action: () => Promise<T>): Promise<T> {
    try {
      return await action();
    } catch (error) {
      if (error instanceof PrinterError) throw error;
      if (error instanceof RangeError) throw new PrinterError('Invalid print job', 'unsupported');
      throw new PrinterError(
        'Communication with the printer failed',
        this.printer.connected ? 'rejected' : 'disconnected',
      );
    }
  }
}

export async function connectMXW01(
  transport: Transport,
  capabilities: PrinterCapabilities,
  options?: PrinterOptions,
): Promise<MXW01Connection> {
  const printer = new MXW01Printer(transport, options);
  await printer.connect();
  return new MXW01Connection(printer, capabilities);
}
