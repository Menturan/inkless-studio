import { useEffect } from 'react';
import type { Template } from '../../document/schema';
import { ensureFontsLoaded } from '../../fonts/load';
import { previewTexts } from './templatePreview';

/** Loads the fonts the template cards draw, once per list (fonts no longer load at start-up). */
export function useTemplateFonts(templates: readonly Template[]): void {
  useEffect(() => {
    const families = new Set<string>();
    for (const template of templates) {
      for (const line of previewTexts(template)) families.add(line.fontFamily);
    }
    ensureFontsLoaded([...families], ['normal', 'bold']).catch((error: unknown) => {
      console.error(error);
    });
  }, [templates]);
}
