import type { PrintSettings } from '../../document/schema';
import { getProject, saveProject } from '../../storage';

/** Remembers darkness, mode and copies in the design (read fresh so nothing else is lost). */
export async function savePrintSettings(
  documentId: string,
  patch: Partial<Pick<PrintSettings, 'darkness' | 'mode' | 'copies'>>,
): Promise<void> {
  const fresh = await getProject(documentId);
  await saveProject({ ...fresh, printSettings: { ...fresh.printSettings, ...patch } });
}
