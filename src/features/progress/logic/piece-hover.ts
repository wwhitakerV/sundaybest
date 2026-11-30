import { motion } from "@/theme";

/** How far a piece hovers from where it rests, in points, and about how long one drift takes. */
export const HOVER = {
  reach: motion.planObject.hoverPt,
  ms: motion.planObject.hoverMs,
  /** How long the hover takes to ease in once the pieces come to rest, so they never jump. */
  easeMs: motion.planObject.hoverEaseMs,
};
/** Each piece's own pace, set by the golden ratio so no two keep time. */
const GOLDEN = 0.618034;

/**
 * Where piece `index` of the broken shell hovers at `ms`: a few points from
 * where it rests (`HOVER`), slowly, across and up and down at paces of its
 * own — so the pieces drift out of step, as if held in the light, never
 * moving together.
 */
export function hoverAt(index: number, ms: number): [number, number] {
  "worklet";
  const pace = HOVER.ms * (1 + 0.45 * ((index * GOLDEN) % 1));
  const each = HOVER.reach * 0.7;
  return [
    each * Math.sin((Math.PI * 2 * ms) / pace + index * 2.4),
    each * Math.sin((Math.PI * 2 * ms) / (pace * 1.31) + index * 1.7),
  ];
}

/**
 * How much of its hover a piece has, `sinceRest` ms after the pieces came to
 * rest (0–1): none at first, so they set off from exactly where they landed,
 * easing in over `HOVER.easeMs`.
 */
export function hoverEase(sinceRest: number): number {
  "worklet";
  const t = Math.min(1, Math.max(0, sinceRest / HOVER.easeMs));
  return t * t * (3 - 2 * t);
}
