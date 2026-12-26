/** How many letters are in flight at once: the ribbon's length. */
export const RIBBON_WINDOW = 9;

/**
 * How far letter `slot` has landed (0–1) when the ribbon has reached
 * `progress`: it starts as the ribbon reaches it and settles `RIBBON_WINDOW`
 * slots later, easing out — quick from a distance, soft onto the page.
 */
export function ribbonLanding(progress: number, slot: number): number {
  "worklet";
  const t = Math.min(1, Math.max(0, (progress - slot) / RIBBON_WINDOW));
  return 1 - (1 - t) * (1 - t) * (1 - t);
}

/**
 * Where a line's ribbon has reached (`progress` for `ribbonLanding`),
 * `elapsedMs` since it began, a letter every `letterMs`, `length` letters
 * long: held still before it begins and once its last letter has landed, so
 * a line that isn't writing gives its letters nothing to do. Worklet.
 */
export function ribbonAt(elapsedMs: number, letterMs: number, length: number): number {
  "worklet";
  return Math.min(length + RIBBON_WINDOW, Math.max(0, elapsedMs / letterMs));
}

/** How far below its place a letter starts. */
const RISE = 7;
/** How much smaller it starts: growing up into its place, never down onto it. */
const SMALL = 0.12;
/** How far it starts tipped back on its baseline, lying flat like a ribbon before it stands. */
const TIP_DEG = 70;
/** The depth the tip is seen with: enough to read as turning, not as squashing. */
const PERSPECTIVE = 320;

type Pose = {
  opacity: number;
  transform: (
    { perspective: number } | { translateY: number } | { rotateX: string } | { scale: number }
  )[];
};

/**
 * A letter's look, `landed` (0–1) into its place: just below it, a little
 * small, tipped back on its baseline, swinging up as it rises; landed, flat
 * — no transform left on it, so a page of written letters costs nothing to
 * draw. Worklet.
 */
export function letterPose(landed: number): Pose {
  "worklet";
  if (landed >= 1) return { opacity: 1, transform: [] };
  const away = 1 - landed;
  return {
    opacity: landed,
    transform: [
      { perspective: PERSPECTIVE },
      { translateY: RISE * away },
      { rotateX: `${TIP_DEG * away}deg` },
      { scale: 1 - SMALL * away },
    ],
  };
}

/**
 * The ribbon's slots: one per letter of every paragraph, in order, with
 * `pauseSlots` empty ones between paragraphs — a breath that keeps the clock
 * running, so letters still in flight never stop mid-air. `starts` is each
 * paragraph's first slot; `letterAt` what each slot writes ("" for a pause).
 */
export function ribbonSlots(paragraphs: readonly string[], pauseSlots: number) {
  const starts: number[] = [];
  const letterAt: string[] = [];
  paragraphs.forEach((text, index) => {
    if (index > 0) for (let pause = 0; pause < pauseSlots; pause += 1) letterAt.push("");
    starts.push(letterAt.length);
    for (let at = 0; at < text.length; at += 1) letterAt.push(text.charAt(at));
  });
  return { starts, letterAt, total: letterAt.length };
}
