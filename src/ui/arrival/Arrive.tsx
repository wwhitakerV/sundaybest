import { useContext, useEffect, useRef, useState, type ReactNode } from "react";
import type { StyleProp, ViewStyle } from "react-native";
import Animated, {
  Easing,
  ReduceMotion,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from "react-native-reanimated";

import { motion } from "@/theme";
import { ArrivalContext } from "./arrival";

const { delayMs, durationMs, staggerMs, fromY } = motion.arrival;

export type ArriveProps = {
  /** It comes down into place from just above, or rises into it from just below. */
  from: "above" | "below";
  /** Its place in the cascade, from 0: each comes a beat behind the one before. */
  order: number;
  /** Its layout: it wraps what arrives, so it takes that piece's place (`flex`, for one that fills). */
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
  /** Once it has come to rest in its place: for what must be measured where it ends up, not on its way. */
  onSettled?: () => void;
  testID?: string;
};

/**
 * A piece of a page that arrives once a cover lifts off it (the launch intro):
 * hidden while covered, then — a beat after the cover has fully gone — fading in
 * as it drifts into place (`motion.arrival`, Daily reminder's reveal held and
 * lengthened). Away from a launch, or mounted after the page was revealed, it
 * simply shows. Reduce Motion skips the motion.
 */
export function Arrive({ from, order, style, children, onSettled, testID }: ArriveProps) {
  const state = useContext(ArrivalContext);
  // Only a piece that was there, waiting, when the cover lifted comes in.
  const [awaited] = useState(() => state === "waiting");
  const shown = useSharedValue(awaited ? 0 : 1);
  const shift = from === "above" ? -fromY : fromY;
  // The newest callback, so a caller's fresh function never restarts the arrival.
  const settled = useRef(onSettled);
  useEffect(() => {
    settled.current = onSettled;
  }, [onSettled]);

  useEffect(() => {
    if (!awaited || state !== "arriving") return;
    const land = () => settled.current?.();
    shown.set(
      withDelay(
        delayMs + order * staggerMs,
        withTiming(
          1,
          {
            duration: durationMs,
            easing: Easing.out(Easing.cubic),
            reduceMotion: ReduceMotion.System,
          },
          (finished) => {
            if (finished) runOnJS(land)();
          },
        ),
      ),
    );
  }, [awaited, state, order, shown]);

  // Settled without ever arriving (a page that found it had nothing to play): simply there.
  const skipped = state === "settled";
  const arriving = useAnimatedStyle(() => {
    const progress = skipped && shown.get() === 0 ? 1 : shown.get();
    const offset = shift * (1 - progress);
    // Never a negative zero once in place.
    return { opacity: progress, transform: [{ translateY: offset === 0 ? 0 : offset }] };
  });

  return (
    <Animated.View testID={testID} style={[style, arriving]}>
      {children}
    </Animated.View>
  );
}
