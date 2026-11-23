import {
  runOnJS,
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

/** The shake's steps, read out of the theme once: the worklet takes two plain values, not the whole of `motion`. */
const SHAKE_OFFSETS = [...motion.shake.offsets];
const SHAKE_STEP_MS = motion.shake.stepMs;

/**
 * RISE's board knocked by each black burst: a short side-to-side shake dying
 * away (`motion.shake`), so the wrong one getting through lands as a jolt.
 * Still under Reduce Motion. Give the board's wrapper the style. An error
 * here is said (`onError`), never thrown: thrown on the UI thread, it would
 * abort the app.
 */
export function useBoardShake(
  game: SharedValue<RiseGame>,
  onError: (where: string, message: string) => void,
) {
  const reduceMotion = useReduceMotion();
  const offset = useSharedValue(0);
  useAnimatedReaction(
    () => game.get().events.bursts,
    (next, previous) => {
      if (reduceMotion || previous === null || next <= previous) return;
      try {
        const [first, ...rest] = SHAKE_OFFSETS.map((to) =>
          withTiming(to, { duration: SHAKE_STEP_MS }),
        );
        if (first) offset.set(withSequence(first, ...rest));
      } catch (error) {
        runOnJS(onError)("shake", String(error));
      }
    },
    [reduceMotion],
  );
  return useAnimatedStyle(() => ({ transform: [{ translateX: offset.get() }] }));
}
