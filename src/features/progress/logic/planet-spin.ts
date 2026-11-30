import { motion } from "@/theme";

/** Where Reduce Motion holds it: turned a little, its ridges across its face. */
export const STILL_SPIN = 1.2;
const TURN_MS = motion.planObject.turnMs;

/** How far the planet has turned on its axis (radians) after `ms` of its own clock: once every `motion.planObject.turnMs`. */
export function planetSpin(ms: number): number {
  "worklet";
  return STILL_SPIN + (Math.PI * 2 * ms) / TURN_MS;
}
