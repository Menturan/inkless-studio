import type { DocFormat, InklessDocument, Template } from '../../document/schema';
import { createDocumentContent } from '../../editor/factories';
import { formatForProfile, mmToDots } from '../../media/geometry';
import type { MediaProfile } from '../../media/types';
import { createProject } from '../../storage';
import { uniqueDesignName } from './uniqueName';

export const NEW_STRIP_LENGTH_MM = 60;
export const NEW_BANNER_LENGTH_MM = 300;

export type NewDesignKind = 'strip' | 'banner';

/** An empty design in the given format, named "Strip", "Strip 2"…; a draft until kept. */
export async function createDesign(format: DocFormat, baseName: string): Promise<InklessDocument> {
  return createProject(createDocumentContent(format, await uniqueDesignName(baseName)), {
    draft: true,
  });
}

export function createStrip(): Promise<InklessDocument> {
  return createDesign({ kind: 'strip', lengthDots: mmToDots(NEW_STRIP_LENGTH_MM) }, 'Strip');
}

export function createBanner(): Promise<InklessDocument> {
  return createDesign({ kind: 'banner', lengthDots: mmToDots(NEW_BANNER_LENGTH_MM) }, 'Banner');
}

export function createLabel(profile: MediaProfile): Promise<InklessDocument> {
  return createDesign(formatForProfile(profile), 'Label');
}

/** A new design from a template, under a name no other design has; a draft until kept. */
export async function createFromTemplate(template: Template): Promise<InklessDocument> {
  const name = await uniqueDesignName(template.content.name);
  return createProject({ ...template.content, name }, { draft: true });
}
