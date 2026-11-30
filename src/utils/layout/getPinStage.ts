/**
 * How many of a held section heading's lines are held, the page scrolled
 * `scroll` points (`getPinRange`): none while it's below the bar, then the
 * heading, then each line under it as it joins. A worklet, so it's read on
 * the UI thread as the page scrolls.
 */
export function getPinStage(
  scroll: number,
  { pinAt, joinAts }: { pinAt: number; joinAts: readonly number[] },
): number {
  "worklet";
  if (scroll < pinAt) return 0;
  let held = 1;
  for (const joinAt of joinAts) {
    if (scroll < joinAt) break;
    held += 1;
  }
  return held;
}
