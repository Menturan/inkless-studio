import { useEffect, useState } from 'react';
import { getImageUrl } from '../../storage';
import { loadAssetBitmap } from './imageSource';

export interface LoadedAsset {
  bitmap: ImageBitmap;
  /** An object URL of the original, for the cropper. */
  url: string;
}

/** The original image of an element: decoded for previews and as a URL for the cropper. */
export function useImageAsset(assetId: string): { asset: LoadedAsset | null; failed: boolean } {
  const [state, setState] = useState<{ asset: LoadedAsset | null; failed: boolean }>({
    asset: null,
    failed: false,
  });
  useEffect(() => {
    let stale = false;
    let revoke: (() => void) | undefined;
    Promise.all([loadAssetBitmap(assetId), getImageUrl(assetId)])
      .then(([bitmap, { url, revoke: release }]) => {
        revoke = release;
        if (stale) {
          release();
          return;
        }
        setState({ asset: { bitmap, url }, failed: false });
      })
      .catch((error: unknown) => {
        console.error(error);
        if (!stale) setState({ asset: null, failed: true });
      });
    return () => {
      stale = true;
      revoke?.();
    };
  }, [assetId]);
  return state;
}
