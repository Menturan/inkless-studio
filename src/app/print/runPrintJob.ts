import { keepScreenOn } from '../../lib/screenWakeLock';
import { PrinterError, type PrinterConnection } from '../../printer';
import type { PrintJob } from './buildPrintJob';

export interface RunPrintJobInput {
  connection: PrinterConnection;
  job: PrintJob;
  darkness: number;
  heatProtection: boolean;
  labelMode: boolean;
  signal?: AbortSignal;
  onProgress?: (fraction: number) => void;
}

/**
 * Sends a composed job: pulls the paper back first when the roll needs it, then prints, keeping
 * the screen on meanwhile.
 * Rejects with `PrinterError` (reason "aborted" when the signal fires).
 */
export async function runPrintJob(input: RunPrintJobInput): Promise<void> {
  const { connection, job, signal } = input;
  if (signal?.aborted === true) throw new PrinterError('Printing was cancelled', 'aborted');
  const letScreenLock = keepScreenOn();
  try {
    if (job.retractDots > 0) await connection.retract(job.retractDots);
    await connection.print({
      raster: job.raster,
      darkness: input.darkness,
      heatProtection: input.heatProtection,
      labelMode: input.labelMode,
      signal,
      onProgress: input.onProgress,
    });
  } finally {
    letScreenLock();
  }
}
