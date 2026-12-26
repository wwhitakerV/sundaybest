/** Lower case, spaces collapsed: words as a search compares them. */
export function normalizeSearch(words: string): string {
  return words.toLowerCase().replace(/\s+/g, " ").trim();
}
