import { useEffect } from "react";
import {
  Easing,
  ReduceMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
  type SharedValue,
} from "react-native-reanimated";

import { motion } from "@/theme";

const { delayMs, travel, halfMs } = motion.arrowDrift;
/** `withRepeat`'s count for without end. */
const ENDLESS = -1;

/**
 * An arrow's slow drift towards where it points and back (`motion.arrowDrift`),
 * once it's `moving`, never stopping: how far out it is, in points, for its
 * transform — down for a chevron, right for an arrow. Still under Reduce Motion.
 */
export function useArrowDrift(moving: boolean): SharedValue<number> {
  const drift = useSharedValue(0);
  useEffect(() => {
    if (!moving) return;
    const leg = (to: number) =>
      withTiming(to, {
        duration: halfMs,
        easing: Easing.inOut(Easing.sin),
        reduceMotion: ReduceMotion.System,
      });
    drift.set(withDelay(delayMs, withRepeat(withSequence(leg(travel), leg(0)), ENDLESS)));
  }, [drift, moving]);
  return drift;
}
