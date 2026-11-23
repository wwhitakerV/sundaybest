/**
 * Whether RISE has been learned: the coached practice round had (`seen`), or
 * a real day already played (`resultCount`) — so no one who's played is sent
 * back through it. Unknown (null) until both are known.
 */
export function isPracticeDone(
  seen: boolean | null,
  resultCount: number | undefined,
): boolean | null {
  if (seen === null || resultCount === undefined) return null;
  return seen || resultCount > 0;
}
