import { useContext } from "react";
import { StyleSheet } from "react-native";
import Animated, { useAnimatedStyle, type SharedValue } from "react-native-reanimated";
import { SafeAreaInsetsContext } from "react-native-safe-area-context";

import { motion, space, useTheme } from "@/theme";
import { CompactButton } from "@/ui/atoms/CompactButton";
import { ScrollCueBar } from "@/ui/molecules/ScrollCueBar";
import { FLOATING_NAV_BAR, getFloatingNavBarBottom } from "@/ui/organisms/floatingNavBar";
import { useTabBarReveal } from "@/ui/organisms/tab-bar/use-tab-bar-reveal";

/** Done at the dock's right, small: it hugs its word, as Plans' Continue does. */
const DONE_WIDTH = 110;
/** How far above the bar its white reaches: over the dock's own fade, so it reads solid. */
const WHITE_ABOVE = space[16];

export type DayCompleteDockProps = {
  /** Once the planet has settled: the dock rises as the tab bar does. */
  docked: boolean;
  scrolled: SharedValue<number>;
  /** Once it has risen into place: the page can scroll. */
  onUp: () => void;
  onCue: () => void;
  onDone: () => void;
};

/**
 * Day complete's dock: "TODAY IN REVIEW" beside Done (`ScrollCueBar`),
 * rising into place once the opening's done, as the tab bar does
 * (`useTabBarReveal`). While the page is at its top it sits on solid white,
 * across the screen and down to its foot; as the page scrolls and the cue
 * goes, the white fades, leaving the dock's own fade.
 */
export function DayCompleteDock({ docked, scrolled, onUp, onCue, onDone }: DayCompleteDockProps) {
  const { colors } = useTheme();
  const insetBottom = useContext(SafeAreaInsetsContext)?.bottom ?? 0;
  const rise = useTabBarReveal(docked, onUp);
  const white = useAnimatedStyle(() => ({
    opacity: Math.min(1, Math.max(0, 1 - scrolled.get() / motion.scrollCue.goneAt)),
  }));

  return (
    <Animated.View testID="day-complete-dock" style={rise}>
      <Animated.View
        pointerEvents="none"
        style={[
          styles.white,
          { backgroundColor: colors.background, bottom: -getFloatingNavBarBottom(insetBottom) },
          white,
        ]}
      />
      <ScrollCueBar
        testID="day-complete-cue"
        label="TODAY IN REVIEW"
        hint="Shows the day's details"
        scrolled={scrolled}
        onCue={onCue}
        bobbing={docked}
        action={
          <CompactButton
            testID="day-complete-done-button"
            label="Done"
            tone="dark"
            minWidth={DONE_WIDTH}
            onPress={onDone}
          />
        }
      />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  white: {
    position: "absolute",
    top: -WHITE_ABOVE,
    left: -FLOATING_NAV_BAR.sideMargin,
    right: -FLOATING_NAV_BAR.sideMargin,
  },
});
