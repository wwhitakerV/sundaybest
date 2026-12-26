import { useCallback, useRef } from "react";
import {
  ReduceMotion,
  runOnJS,
  useAnimatedReaction,
  withTiming,
  type SharedValue,
} from "react-native-reanimated";

import { beatFeedback } from "@/core/haptics/haptics";
import { motion } from "@/theme";

/** How far through closing the flood starts pulling back (`leaveSteps`): the tab bar comes back with it. */
const FLOOD_LEAVES_AT = 0.6;

/**
 * The film's way in and out, round Progress's planet. In: a beat lands as
 * the flood covers the page (`flood.ms` on; the tab bar was asked away at
 * the tap). Out (`leave`): the clock stops where it is, and `leaving` runs 0 → 1
 * over `leaveMs` — words, then the colour drawn back into the planet, then
 * the flood pulling back out (`leaveSteps`), the tab bar coming back with it —
 * and then `close`. Asked to leave again while it's leaving, it doesn't.
 * Under Reduce Motion it closes at once.
 */
export function useFilmEntrance(input: {
  time: SharedValue<number>;
  stopped: SharedValue<boolean>;
  leaving: SharedValue<number>;
  instant: boolean;
  close: () => void;
  onTabBarAway: (away: boolean) => void;
}) {
  const { time, stopped, leaving, instant, close, onTabBarAway } = input;
  const leaveStarted = useRef(false);

  useAnimatedReaction(
    () => time.get() >= motion.film.flood.ms,
    (now, before) => {
      if (now && before === false) runOnJS(beatFeedback)();
    },
  );
  useAnimatedReaction(
    () => leaving.get() >= FLOOD_LEAVES_AT,
    (now, before) => {
      if (now && before === false) runOnJS(onTabBarAway)(false);
    },
  );

  const leave = useCallback(() => {
    if (leaveStarted.current) return;
    leaveStarted.current = true;
    stopped.set(true);
    if (instant) onTabBarAway(false);
    leaving.set(
      withTiming(
        1,
        { duration: instant ? 0 : motion.film.leaveMs, reduceMotion: ReduceMotion.System },
        (done) => {
          if (done) runOnJS(close)();
        },
      ),
    );
  }, [stopped, leaving, instant, close, onTabBarAway]);

  return { leave };
}
