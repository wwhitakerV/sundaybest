/**
 * A Bible reference to its book and chapter alone — "Genesis 16:13" to
 * "Genesis 16", "1 John 4:7-8" to "1 John 4" — dropping its verses, ranges
 * and lists. One with no verses, or no chapter, comes back as it is, trimmed.
 */
export function toChapterReference(reference: string): string {
  const trimmed = reference.trim();
  const colon = trimmed.indexOf(":");
  return colon === -1 ? trimmed : trimmed.slice(0, colon).trim();
}
