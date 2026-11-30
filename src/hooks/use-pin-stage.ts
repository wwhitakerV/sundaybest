import { useState } from "react";
import { runOnJS, useAnimatedReaction, type SharedValue } from "react-native-reanimated";

import { getPinStage } from "@/utils/layout/getPinStage";

/**
 * How many of a held heading's lines are held as the page scrolls
 * (`getPinStage`): told only as it changes, never every frame. None while its
 * section isn't laid out.
 */
export function usePinStage(
  scrolled: SharedValue<number>,
  range: { pinAt: number; joinAts: readonly number[] } | null,
): number {
  const [held, setHeld] = useState(0);
  useAnimatedReaction(
    () => (range ? getPinStage(scrolled.get(), range) : 0),
    (now, before) => {
      if (now !== before) runOnJS(setHeld)(now);
    },
  );
  return held;
}
