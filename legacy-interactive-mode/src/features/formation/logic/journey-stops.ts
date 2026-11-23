import { BAND_SETTLE_STIFFNESS, type JourneyLayout } from "./day-band";

/** Where the journey's page comes to rest, and what it can't scroll past (`day-band`). */

/** How close to a stop counts as on it (steps). */
const ON_STOP = 0.001;
/** How close to a faculty still to do a scroll counts as going on from it (steps): as it's still easing in. */
const GATE_CATCH = 0.05;

// Worklets are constants once compiled, never hoisted: each stands above its users.
/** The stop nearest `value`. */
function nearestStop(value: number, stops: readonly number[]): number {
  "worklet";
  let best = stops[0] ?? 0;
  for (let i = 1; i < stops.length; i += 1) {
    if (Math.abs(stops[i]! - value) < Math.abs(best - value)) best = stops[i]!;
  }
  return best;
}

/** Whether `p` is inside a band: on its first step or its last is outside, Day 1's resting place in. */
function insideBand(p: number, layout: JourneyLayout): boolean {
  "worklet";
  const { bands } = layout;
  for (let b = 0; b < bands.length; b += 1) {
    const band = bands[b]!;
    if ((p > band.start || (band.from > 0 && p === band.start)) && p < band.end) return true;
  }
  return false;
}

/** How firmly the page moves on its own from `at` to `target`: `stiffness` within a day, gently through a band. */
export function journeyPull(
  at: number,
  target: number,
  stiffness: number,
  layout: JourneyLayout,
): number {
  "worklet";
  return insideBand(at, layout) || insideBand(target, layout) ? BAND_SETTLE_STIFFNESS : stiffness;
}

/**
 * Where a page let go at `from` comes to rest, thrown `projected` steps on
 * (`moved`, with enough speed to mean it). Let go still, the nearest stop.
 * Thrown, on to the next stop that way, and further as far as the throw
 * reaches — but a band's resting place always catches it: only a scroll or
 * a throw from inside the band goes past.
 */
export function journeySettle(
  from: number,
  projected: number,
  moved: boolean,
  layout: JourneyLayout,
): number {
  "worklet";
  const { stops, stopIsBand, stopIsGate } = layout;
  if (!moved) return nearestStop(from, stops);
  const way = projected > 0 ? 1 : -1;
  let i = way > 0 ? 0 : stops.length - 1;
  while (i >= 0 && i < stops.length && way * (stops[i]! - from) <= ON_STOP) i += way;
  if (i < 0 || i >= stops.length) return nearestStop(from, stops);
  const reach = from + projected;
  // On from a day's screen, a throw carries past what's finished to what's still to do.
  const fromBand = way > 0 && stopIsBand[i - 1] === true && Math.abs(stops[i - 1]! - from) <= ON_STOP;
  while (!stopIsBand[i] && !(way > 0 && stopIsGate[i])) {
    const next = stops[i + way];
    if (next === undefined || (!fromBand && way * (next - reach) > 0)) break;
    i += way;
  }
  return stops[i]!;
}

/** Whether `position` is on a faculty still to do: a scroll on from it goes into it. */
export function isOnGate(position: number, layout: JourneyLayout): boolean {
  "worklet";
  const { stops, stopIsGate } = layout;
  for (let i = 0; i < stops.length; i += 1) {
    if (stopIsGate[i] && Math.abs(stops[i]! - position) < GATE_CATCH) return true;
  }
  return false;
}

/** The furthest a finger can carry the page on from `position`: the next faculty still to do, or the page's end. */
export function gateAhead(position: number, layout: JourneyLayout): number {
  "worklet";
  const { stops, stopIsGate } = layout;
  for (let i = 0; i < stops.length; i += 1) {
    if (stopIsGate[i] && stops[i]! >= position) return stops[i]!;
  }
  return layout.last;
}
