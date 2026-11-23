/** Let go past this share of the sheet's height, it closes. */
const CLOSE_SHARE = 0.25;
/** Flicked down at least this fast (points a second), it closes however far it went. */
const FLICK = 800;
/** Let go slowly but far enough, it still leaves at least this fast (points a second): never a stall. */
const LEAST_EXIT = 1200;

/**
 * A sheet let go after a drag down by its top, as iOS's sheets go: whether
 * it closes — past a quarter of its `height`, or flicked down, and never
 * when flicked back up — and the speed it goes on at, the finger's own
 * (points a second), so it carries straight on without a pause. Worklet.
 */
export function sheetRelease(
  translationY: number,
  velocityY: number,
  height: number,
): { closes: boolean; velocity: number } {
  "worklet";
  const closes = velocityY > FLICK || (translationY > height * CLOSE_SHARE && velocityY > -FLICK);
  return { closes, velocity: closes ? Math.max(velocityY, LEAST_EXIT) : velocityY };
}
