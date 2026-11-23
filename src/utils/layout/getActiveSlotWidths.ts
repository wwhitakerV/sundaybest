/**
 * A row of `count` slots across `rowWidth`, the one at `activeIndex` given
 * the room its words need (`active`) and the rest sharing what's left
 * evenly — never less than `least` each, the active one giving up room
 * first. Each slot's width and where it starts (`x`), left to right.
 */
export function getActiveSlotWidths(
  rowWidth: number,
  count: number,
  activeIndex: number,
  { active, least }: { active: number; least: number },
): { width: number; x: number }[] {
  if (count <= 0 || rowWidth <= 0) return [];
  if (count === 1) return [{ width: rowWidth, x: 0 }];
  const others = count - 1;
  const activeWidth = Math.max(least, Math.min(active, rowWidth - others * least));
  const otherWidth = (rowWidth - activeWidth) / others;
  let x = 0;
  return Array.from({ length: count }, (_, index) => {
    const width = index === activeIndex ? activeWidth : otherWidth;
    const slot = { width, x };
    x += width;
    return slot;
  });
}
