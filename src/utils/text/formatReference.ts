/**
 * A Scripture reference set as a reference is: a verse range with an en
 * dash, not the hyphen it arrives with — "Matthew 13:20-22" → "Matthew 13:20–22".
 */
export function formatReference(reference: string): string {
  return reference.replace(/(\d)\s*-\s*(\d)/g, "$1–$2");
}
