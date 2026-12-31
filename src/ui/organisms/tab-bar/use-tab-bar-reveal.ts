import { useEffect } from "react";
import {
  runOnJS,
  useAnimatedReaction,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming,
} from "react-native-reanimated";

const REVEAL_DELAY_MS = 350;
// Under-damped on purpose: rises ~6–7pt past rest, then settles — the bounce.
const REVEAL_SPRING = { damping: 10, stiffness: 180, mass: 0.8 };
const HIDE_DURATION_MS = 120;
const HIDDEN_TRANSLATE_Y = 28;

/**
 * The tab bar's reveal: it starts in its hidden position (transparent, 28pt
 * low) and, each time it becomes `visible`, waits 350ms, then springs up and
 * fades in, bouncing a little past its resting place before it settles.
 * When `visible` goes false (a modal or another non-tab screen covers it) it
 * drops back to the hidden position quickly, so the next reveal plays from
 * the start again.
 *
 * `withSpring`/`withTiming` respect the system reduce-motion setting.
 * `onUp`, told the moment it first reaches its resting place on each reveal
 * (a page that waits for its dock before it scrolls).
 */
export function useTabBarReveal(visible: boolean, onUp?: () => void) {
  return useTabBarRevealParts(visible, onUp).bar;
}

/**
 * The reveal in two parts: `bar`, as `useTabBarReveal`; and `steady`, for
 * what rides inside the bar but must stay where it rests while the bar rises
 * and bounces (the tab bar's fade) — the bar's movement undone, so it only
 * fades in with it.
 */
export function useTabBarRevealParts(visible: boolean, onUp?: () => void) {
  const progress = useSharedValue(0);
  useAnimatedReaction(
    () => progress.value >= 1,
    (up, was) => {
      if (up && was === false && onUp) runOnJS(onUp)();
    },
  );

  useEffect(() => {
    progress.value = visible
      ? withDelay(REVEAL_DELAY_MS, withSpring(1, REVEAL_SPRING))
      : withTiming(0, { duration: HIDE_DURATION_MS });
  }, [visible, progress]);

  const bar = useAnimatedStyle(() => ({
    opacity: Math.min(progress.value, 1),
    transform: [{ translateY: (1 - progress.value) * HIDDEN_TRANSLATE_Y }],
  }));
  const steady = useAnimatedStyle(() => ({
    transform: [{ translateY: -(1 - progress.value) * HIDDEN_TRANSLATE_Y }],
  }));
  return { bar, steady };
}
