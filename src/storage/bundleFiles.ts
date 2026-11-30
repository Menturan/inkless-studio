import { fileOpen, fileSave } from 'browser-fs-access';

const BUNDLE_FILE_OPTIONS = {
  description: 'Inkless Studio project',
  extensions: ['.inkless'],
  mimeTypes: ['application/json'],
};

/** Saves via the File System Access API or a download. Rejects with `AbortError` if cancelled. */
export async function saveBundleToFile(blob: Blob, suggestedName: string): Promise<void> {
  const fileName = suggestedName.endsWith('.inkless') ? suggestedName : `${suggestedName}.inkless`;
  await fileSave(blob, { ...BUNDLE_FILE_OPTIONS, fileName });
}

/** Lets the user pick a `.inkless` file. Rejects with `AbortError` if cancelled. */
export async function openBundleFile(): Promise<Blob> {
  return fileOpen(BUNDLE_FILE_OPTIONS);
}
