import { useRef } from "react";
import { useWindowDimensions, type View } from "react-native";
import {
  Easing,
  runOnJS,
  useAnimatedReaction,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming,
  type SharedValue,
} from "react-native-reanimated";

import { useReduceMotion } from "@/core/accessibility/use-reduce-motion";
import { motion } from "@/theme";
import { pointAlong } from "@/utils/motion/pointAlong";
import { revealTo } from "../logic/key-art-reveal";

type Point = { x: number; y: number };

/** In view: this much of the art above the tab bar, which covers the screen's foot. */
const IN_VIEW_SHARE = 0.7;
const TAB_BAR_ROOM = 110;
/** Once a session: it's played, and from then on the card shows as it ends. */
let playedThisSession = false;

/** A sticker slapped on: hidden, then from too big and turned, springing to rest. */
function useSlapStyle(value: SharedValue<number>) {
  const { from, turn } = motion.keyArtReveal;
  return useAnimatedStyle(() => {
    const v = value.get();
    return {
      opacity: v > 0.001 ? 1 : 0,
      transform: [{ scale: from + (1 - from) * v }, { rotate: `${turn * (1 - v)}deg` }],
    };
  });
}

/**
 * Home's key art, the first time it comes into view in a session: the
 * fingertip painting over the wrong answer along its stroke (`path`), the
 * paint showing behind it (`revealTo`), then the stickers slapped on one by
 * one — the timer, the wrong one, the correct one (`motion.keyArtReveal`).
 * Then still. Not `active` (today's board), under Reduce Motion, or once
 * already played, it shows as it ends. Give the art `artRef` and
 * `onArtLayout` so it knows when it's in view.
 */
export function useKeyArtReveal(
  scrolled: SharedValue<number> | null,
  path: readonly Point[],
  height: number,
  active: boolean,
) {
  const reduceMotion = useReduceMotion();
  const { height: windowHeight } = useWindowDimensions();
  const settled = !active || reduceMotion || playedThisSession ? 1 : 0;
  const paint = useSharedValue(settled);
  const timer = useSharedValue(settled);
  const wrong = useSharedValue(settled);
  const correct = useSharedValue(settled);
  const artTop = useSharedValue(-1);
  const artRef = useRef<View>(null);

  function play() {
    if (playedThisSession || !active) return;
    playedThisSession = true;
    const { paintMs, beatMs, staggerMs, slap } = motion.keyArtReveal;
    if (reduceMotion) {
      for (const value of [paint, timer, wrong, correct]) value.set(1);
      return;
    }
    paint.set(withTiming(1, { duration: paintMs, easing: Easing.inOut(Easing.quad) }));
    [timer, wrong, correct].forEach((value, i) => {
      value.set(withDelay(paintMs + beatMs + i * staggerMs, withSpring(1, slap)));
    });
  }

  useAnimatedReaction(
    () => {
      const top = artTop.get();
      const offset = scrolled ? scrolled.get() : 0;
      return top >= 0 && top + height * IN_VIEW_SHARE - offset <= windowHeight - TAB_BAR_ROOM;
    },
    (inView, previous) => {
      if (inView && previous !== true) runOnJS(play)();
    },
  );

  const paintStyle = useAnimatedStyle(() => ({ height: revealTo(path, paint.get(), height) }));
  const timerStyle = useSlapStyle(timer);
  const wrongStyle = useSlapStyle(wrong);
  const correctStyle = useSlapStyle(correct);
  const fingerStyle = useAnimatedStyle(() => {
    const at = pointAlong(path, paint.get());
    return { transform: [{ translateX: at.x }, { translateY: at.y }] };
  });

  return {
    artRef,
    /** Where the art sits on the page, read once it's laid out. */
    onArtLayout: () => {
      artRef.current?.measureInWindow((_x, y) => {
        artTop.set(y + (scrolled ? scrolled.get() : 0));
      });
    },
    paintStyle,
    fingerStyle,
    /** Each sticker's slap — none without the key art (today's board): shown as it is. */
    timerStyle: active ? timerStyle : null,
    wrongStyle,
    correctStyle,
  };
}
