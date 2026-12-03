/**
 * How far a held heading's bar is pushed up off the screen: as far as the
 * page has scrolled past where the next heading (or its section's end) meets
 * the bar's foot
 * (`getPinRange`'s `releaseAt`). A worklet, read every frame as it scrolls.
 */
export function getPinLift(scroll: number, releaseAt: number): number {
  "worklet";
  return Math.max(0, scroll - releaseAt);
}
