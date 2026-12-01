/**
 * The characters of `texts` that may need the emoji font: everything outside Latin (above
 * U+024F), each once, in first-seen order. Passed to `ensureFontsLoaded` so the emoji font's
 * subsets for them are fetched before the canvas draws (a canvas does not wait for fonts), and
 * used as part of a key so a newly typed emoji triggers a load.
 */
export function emojiCandidates(texts: readonly string[]): string {
  const seen = new Set<string>();
  for (const text of texts) {
    for (const character of text) {
      const code = character.codePointAt(0) ?? 0;
      if (code > 0x24f) seen.add(character);
    }
  }
  return [...seen].join('');
}
