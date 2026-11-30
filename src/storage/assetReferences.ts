import type { InklessDocument } from '../document/schema';

/** Every image asset a document uses: image elements and QR logos. */
export function collectAssetIds(document: InklessDocument): Set<string> {
  const ids = new Set<string>();
  for (const element of document.elements) {
    if (element.type === 'image') ids.add(element.assetId);
    if (element.type === 'qr' && element.style.logoAssetId !== null) {
      ids.add(element.style.logoAssetId);
    }
  }
  return ids;
}
