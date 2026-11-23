import {
  useAnimatedReaction,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
  type SharedValue,
} from "react-native-reanimated";

import { useReduceMotion } from "@/core/accessibility/use-reduce-motion";
import type { RiseGame } from "@/entities/rise";
import { motion } from "@/theme";

/**
 * RISE's board knocked by each black burst: a short side-to-side shake dying
 * away (`motion.shake`), so the wrong one getting through lands as a jolt.
 * Still under Reduce Motion. Give the board's wrapper the style.
 */
export function useBoardShake(game: SharedValue<RiseGame>) {
  const reduceMotion = useReduceMotion();
  const offset = useSharedValue(0);
  useAnimatedReaction(
    () => game.get().events.bursts,
    (next, previous) => {
      if (reduceMotion || previous === null || next <= previous) return;
      const [first, ...rest] = motion.shake.offsets.map((to) =>
        withTiming(to, { duration: motion.shake.stepMs }),
      );
      if (first) offset.set(withSequence(first, ...rest));
    },
    [reduceMotion],
  );
  return useAnimatedStyle(() => ({ transform: [{ translateX: offset.get() }] }));
}
