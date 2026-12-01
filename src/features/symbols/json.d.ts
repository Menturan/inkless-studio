/**
 * The icon and emoji data are plain JSON files that TypeScript does not resolve (no
 * `resolveJsonModule`). They are typed `unknown` and parsed with zod where they are loaded.
 */
declare module '@tabler/icons/icons.json' {
  const data: unknown;
  export default data;
}
declare module '@tabler/icons/tabler-nodes-outline.json' {
  const data: unknown;
  export default data;
}
declare module '@tabler/icons/tabler-nodes-filled.json' {
  const data: unknown;
  export default data;
}
declare module 'emojibase-data/en/compact.json' {
  const data: unknown;
  export default data;
}
