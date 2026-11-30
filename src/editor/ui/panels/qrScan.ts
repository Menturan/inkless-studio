import type { QrElement } from '../../../document/schema';
import { buildQrPayload } from '../../../features/qr/payload';
import {
  dotsPerModule,
  estimateModuleCount,
  scanVerdict,
  type ScanVerdict,
} from '../../../features/qr/scannability';

export type QrScanInfo =
  | { state: 'empty' }
  | { state: 'too-long' }
  | { state: 'measured'; verdict: ScanVerdict; dotsPerModule: number };

/** How well the code scans at its current size: dots per module and the verdict for it. */
export function qrScanInfo(element: Pick<QrElement, 'content' | 'style' | 'size'>): QrScanInfo {
  const payload = buildQrPayload(element.content);
  if (payload === '') return { state: 'empty' };
  const level = element.style.logoAssetId === null ? element.style.errorCorrection : 'H';
  try {
    const modules = estimateModuleCount(payload, level);
    const dots = dotsPerModule(element.size, modules, element.style.margin);
    return { state: 'measured', verdict: scanVerdict(dots), dotsPerModule: dots };
  } catch (error) {
    if (error instanceof RangeError) return { state: 'too-long' };
    throw error;
  }
}
