import { listProjects } from '../../storage';

/** "Strip", then "Strip 2", "Strip 3"… the first name no existing design has. */
export function uniqueName(base: string, existing: readonly string[]): string {
  const taken = new Set(existing);
  if (!taken.has(base)) return base;
  for (let n = 2; ; n++) {
    const candidate = `${base} ${String(n)}`;
    if (!taken.has(candidate)) return candidate;
  }
}

/** A default name for a new design that no stored design has yet. */
export async function uniqueDesignName(base: string): Promise<string> {
  const { projects } = await listProjects();
  return uniqueName(
    base,
    projects.map((project) => project.name),
  );
}
