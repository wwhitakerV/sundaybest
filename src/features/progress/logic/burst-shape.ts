/**
 * The burst's timing, as shares of it: how long the shell strains before it
 * breaks (`strain`); how long its strain takes to let go (`release`); and how
 * soon after it breaks its red ring has flown out and gone (`ring`, of what's
 * left).
 */
export const BURST = { strain: 0.2, release: 0.08, ring: 0.5 };
/** How sharply its pieces slow into place: the higher, the more of the way they fly at once. */
const SETTLE = 4;

function clamp01(value: number): number {
  "worklet";
  return Math.min(1, Math.max(0, value));
}

/**
 * The shape of the moment the shell bursts, `t` of the way through it (0–1):
 * how hard it strains, still whole, gathering in on itself (`strain`); how far
 * its pieces have flown out (`opened`) — most of the way at once, slowing into
 * place, only ever outward; and how far the red ring round it has blown out
 * and away (`ring`), the moment it breaks.
 */
export function burstShape(t: number): { strain: number; opened: number; ring: number } {
  "worklet";
  const at = clamp01(t);
  const strain =
    at < BURST.strain ? (at / BURST.strain) ** 2 : clamp01(1 - (at - BURST.strain) / BURST.release);
  const p = clamp01((at - BURST.strain) / (1 - BURST.strain));
  return { strain, opened: 1 - (1 - p) ** SETTLE, ring: clamp01(p / BURST.ring) };
}
