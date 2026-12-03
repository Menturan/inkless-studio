/** Route paths of the app (hash router). Ids are encoded so they survive the URL. */
export const ROUTES = {
  home: '/',
  templates: '/templates',
  settings: '/settings',
  newRoll: '/settings/rolls/new',
  share: '/share',
  puzzles: '/puzzles',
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

export function puzzlePath(kind: string): string {
  return `/puzzles/${encodeURIComponent(kind)}`;
}

export function puzzlePrintPath(kind: string, part: 'puzzle' | 'answers'): string {
  const base = `${puzzlePath(kind)}/print`;
  return part === 'answers' ? `${base}?part=answers` : base;
}

export function puzzleAnswersPath(kind: string): string {
  return `${puzzlePath(kind)}/answers`;
}
