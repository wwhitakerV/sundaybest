import { clampUnit } from "./clampUnit";

/**
 * A 0–1 progress eased in and out (cubic): setting off gently, travelling,
 * and settling gently — halfway at halfway. Held to 0–1. A worklet, so it
 * runs on the UI thread with the scroll.
 */
export function easeInOut(progress: number): number {
  "worklet";
  const t = clampUnit(progress);
  return t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
}
