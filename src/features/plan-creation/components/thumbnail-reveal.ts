import type { ViewStyle } from "react-native";
import type { CSSStyle } from "react-native-reanimated";

import { motion } from "@/theme";

const { durationMs, staggerMs, fromScale } = motion.thumbnailReveal;

const SETTLE = {
  from: { opacity: 0, transform: [{ scale: fromScale }] },
  to: { opacity: 1, transform: [{ scale: 1 }] },
};
const FADE = { from: { opacity: 0 }, to: { opacity: 1 } };

/**
 * A thumbnail filling its grey slot, `order` turns after the first — once
 * the slots have handed over from the page's opening shape (`handoffMs`) —
 * fading in as it settles from a little smaller (only fading with motion
 * reduced). `backwards` keeps it unseen through its wait.
 */
export function thumbnailReveal(order: number, still: boolean): CSSStyle<ViewStyle> {
  return {
    animationName: still ? FADE : SETTLE,
    animationDuration: durationMs,
    animationDelay: motion.handoffMs + order * staggerMs,
    animationTimingFunction: "ease-out",
    animationFillMode: "backwards",
  };
}
