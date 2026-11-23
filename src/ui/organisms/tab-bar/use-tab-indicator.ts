import { useEffect } from "react";
import { useAnimatedStyle, useSharedValue, withSpring, withTiming } from "react-native-reanimated";

import { motion } from "@/theme";

export type TabLayout = { x: number; width: number };

const INDICATOR_SPRING = motion.slide;
const INDICATOR_FADE_OUT_MS = 150;

/**
 * The tab bar's active-tab pill: springs to the active tab's measured
 * `x`/`width` and fades in whenever it has somewhere to go, and fades out
 * when the focused route has no tab of its own — or, `faded`, springs out
 * where it is while something else marks the active item. Shared
 * values persist, so a rapid re-tap re-targets the in-flight spring instead
 * of restarting it. `withSpring` respects the system reduce-motion setting.
 */
export function useTabIndicator(activeLayout: TabLayout | undefined, faded = false) {
  const indicatorX = useSharedValue(0);
  const indicatorWidth = useSharedValue(0);
  const indicatorOpacity = useSharedValue(0);

  useEffect(() => {
    if (!activeLayout) {
      // The focused route has no tab (Settings): nothing is active, so the
      // pill fades out where it is and springs from there on the next tab.
      indicatorOpacity.value = withTiming(0, { duration: INDICATOR_FADE_OUT_MS });
      return;
    }
    indicatorX.value = withSpring(activeLayout.x, INDICATOR_SPRING);
    indicatorWidth.value = withSpring(activeLayout.width, INDICATOR_SPRING);
    // Faded, it still goes where it's going, unseen, and springs back in from there.
    indicatorOpacity.value = withSpring(faded ? 0 : 1, INDICATOR_SPRING);
  }, [activeLayout, faded, indicatorX, indicatorWidth, indicatorOpacity]);

  return useAnimatedStyle(() => ({
    opacity: indicatorOpacity.value,
    width: indicatorWidth.value,
    transform: [{ translateX: indicatorX.value }],
  }));
}
