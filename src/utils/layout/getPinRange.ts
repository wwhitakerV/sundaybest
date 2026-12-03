/** A line laid out down the page: its top, and its height. */
type PinLine = { y: number; height: number };

/** Where a section's parts sit down its page, in points from the top of its scroll's content. */
export type PinAnchors = {
  /** Its heading's top, and its height. */
  headY: number;
  headHeight: number;
  /** The lines that join the heading in turn as each reaches the bar, top to bottom. */
  joins: readonly PinLine[];
  /** Where its heading is pushed off: the next heading's top, or the section's end. */
  endY: number;
};

/** The bar it's held in: its first line's top on the screen, between its lines, and under its last. */
export type PinBar = { clearTop: number; gap: number; pad: number };

/** How far the page has scrolled as the heading's held, each line joins it, and the bar's pushed off. */
export type PinRange = { pinAt: number; joinAts: number[]; releaseAt: number };

/**
 * A section heading held at the screen's top as iOS's are: held from the
 * moment it reaches the bar's first line; joined by each line under it as
 * that line reaches its own slot in the bar, stacking; and pushed off as
 * `endY` (the next heading, or the section's end) reaches the bar's foot — each never before the one
 * before it.
 */
export function getPinRange({
  headY,
  headHeight,
  joins,
  endY,
  clearTop,
  gap,
  pad,
}: PinAnchors & PinBar): PinRange {
  const pinAt = headY - clearTop;
  const joinAts: number[] = [];
  let slot = clearTop + headHeight;
  let last = pinAt;
  for (const line of joins) {
    slot += gap;
    last = Math.max(last, line.y - slot);
    joinAts.push(last);
    slot += line.height;
  }
  const releaseAt = Math.max(last, endY - (slot + pad));
  return { pinAt, joinAts, releaseAt };
}
