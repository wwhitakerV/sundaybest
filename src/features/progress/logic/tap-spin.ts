import { Easing } from "react-native-reanimated";

import { motion } from "@/theme";

const { quickenMs, fastMs, easeMs } = motion.film.spin;
const easeInOut = Easing.inOut(Easing.quad);

/** How many times its own speed the planet turns at the height of its spin: Day complete's finale, one turn in its spin's time. */
export const TAP_SPIN_SPEED = motion.planObject.turnMs / motion.finishIntro.spin.turnMs;

/** The whole spin, from the tap: quickening, its fast turn, and slowing back to its own turn. */
export const SPIN_MS = quickenMs + fastMs + easeMs;

/**
 * How many times its own speed Progress's planet turns, `ms` after it's
 * tapped: a whole one quickens at once, turns once fast, and slows back to
 * its own turn, as Day complete's does. Worklet.
 */
export function tapSpinSpeed(ms: number): number {
  "worklet";
  const quick = Math.min(1, Math.max(0, ms / quickenMs));
  const slow = Math.min(1, Math.max(0, (ms - quickenMs - fastMs) / easeMs));
  const height = easeInOut(quick) * (1 - easeInOut(slow));
  return 1 + (TAP_SPIN_SPEED - 1) * height;
}
