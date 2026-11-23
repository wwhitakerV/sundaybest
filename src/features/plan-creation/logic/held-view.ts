import type { GenerationBarView } from "./generation-bar";

function sameView(a: GenerationBarView, b: GenerationBarView): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

/**
 * What the open generation sheet shows next: the bar's view as it changes,
 * but never nothing once it has shown a build. A ready build can be taken off
 * the bar while the sheet is up — opened from Plan Detail, or Open tapped as
 * the sheet slides away — and the sheet keeps the plan ready until it's gone.
 * The same view is kept as is, so holding it never re-renders.
 */
export function nextHeldView(
  held: GenerationBarView | null,
  current: GenerationBarView | null,
): GenerationBarView | null {
  if (!current) return held;
  if (held && sameView(held, current)) return held;
  return current;
}
