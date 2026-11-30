import QRCodeStyling from 'qr-code-styling';
import type { QrContent, QrStyle } from '../../document/schema';
import { buildQrPayload } from './payload';
import { estimateModuleCount, marginDots } from './scannability';

export interface RenderQrOptions {
  content: QrContent;
  style: QrStyle;
  /** Side of the square image in pixels (printer dots), quiet zone included. */
  sizeDots: number;
  /** Image for the middle of the code; forces error correction level H. */
  logo?: Blob | null;
}

/** A PNG of the QR code: black on white, the quiet zone `style.margin` modules wide. */
export async function renderQrCode({
  content,
  style,
  sizeDots,
  logo,
}: RenderQrOptions): Promise<Blob> {
  const payload = buildQrPayload(content);
  if (payload === '') throw new Error('There is nothing to encode.');
  const errorCorrectionLevel = logo ? 'H' : style.errorCorrection;
  // The library's margin is in pixels and shrinks the code, so it is derived from the module
  // count to come out at `style.margin` modules.
  const modules = estimateModuleCount(payload, errorCorrectionLevel);
  const logoUrl = logo ? URL.createObjectURL(logo) : undefined;
  try {
    const qrCode = new QRCodeStyling({
      type: 'canvas',
      width: sizeDots,
      height: sizeDots,
      margin: marginDots(sizeDots, modules, style.margin),
      data: payload,
      image: logoUrl,
      qrOptions: { errorCorrectionLevel },
      dotsOptions: { type: style.dotType, color: '#000000' },
      cornersSquareOptions: { type: style.cornerSquareType, color: '#000000' },
      cornersDotOptions: { type: style.cornerDotType, color: '#000000' },
      backgroundOptions: { color: '#ffffff' },
      imageOptions: { hideBackgroundDots: true, imageSize: 0.3, margin: 2 },
    });
    const png = await qrCode.getRawData('png');
    if (!(png instanceof Blob)) throw new Error('The QR code could not be drawn.');
    return png;
  } finally {
    if (logoUrl) URL.revokeObjectURL(logoUrl);
  }
}
