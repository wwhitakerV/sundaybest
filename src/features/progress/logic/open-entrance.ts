import { motion } from "@/theme";

const { enterFrom } = motion.planObject;

/**
 * How an already-open planet looks `t` (0–1, eased) through its entrance:
 * fading in as its pieces ease from a little larger to their places — or,
 * `still` (Reduce Motion), only fading.
 */
export function openEntrance(t: number, still: boolean): { opacity: number; scale: number } {
  "worklet";
  return { opacity: t, scale: still ? 1 : 1 + (enterFrom - 1) * (1 - t) };
}
