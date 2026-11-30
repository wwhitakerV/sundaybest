import { useState } from "react";
import { runOnJS, useAnimatedReaction, type SharedValue } from "react-native-reanimated";

/**
 * Whether the page has scrolled past a line (`at`, in points down it): told
 * only as it crosses, never every frame — for a part to rest while it's out
 * of view.
 */
export function useScrolledPast(scrolled: SharedValue<number>, at: number): boolean {
  const [past, setPast] = useState(false);
  useAnimatedReaction(
    () => scrolled.get() > at,
    (now, before) => {
      if (now !== before) runOnJS(setPast)(now);
    },
  );
  return past;
}
