/** Route paths of the app (hash router). Ids are encoded so they survive the URL. */
export const ROUTES = {
  home: '/',
  templates: '/templates',
  settings: '/settings',
  newRoll: '/settings/rolls/new',
  share: '/share',
} as const;

export function editPath(documentId: string): string {
  return `/edit/${encodeURIComponent(documentId)}`;
}

export function printPath(documentId: string): string {
  return `/print/${encodeURIComponent(documentId)}`;
}

export function rollPath(profileId: string): string {
  return `/settings/rolls/${encodeURIComponent(profileId)}`;
}
