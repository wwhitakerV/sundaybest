/**
 * A text's FNV-1a 32-bit hash: the same text always gives the same unsigned
 * 32-bit number, and texts a character apart give very different ones. For
 * seeding `mulberry32` from an id. Not cryptographic: never for anything secret.
 */
export function hashString(text: string): number {
  let hash = 0x811c9dc5;
  for (let index = 0; index < text.length; index += 1) {
    hash ^= text.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}
