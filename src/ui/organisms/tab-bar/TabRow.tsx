import type { ReactNode } from "react";
import { StyleSheet, type LayoutChangeEvent, type StyleProp, type ViewStyle } from "react-native";
import Animated, { type AnimatedStyle } from "react-native-reanimated";

import { useTheme } from "@/theme";
import {
  CAPSULE_H_PADDING,
  CAPSULE_V_PADDING,
  TAB_HEIGHT,
  TAB_PILL_RADIUS,
} from "./tab-bar-geometry";
import { useTabIndicator, type TabLayout } from "./use-tab-indicator";

export type TabRowProps = {
  /** Where the active item sits in the row (its `x` counting the row's inset, as its `onLayout` gives it); none for no pill. */
  activeLayout: TabLayout | undefined;
  children: ReactNode;
  /** Whether it takes taps — not while the tab bar's gathered away. */
  pointerEvents?: "auto" | "none";
  style?: StyleProp<AnimatedStyle<ViewStyle>>;
  onLayout?: (event: LayoutChangeEvent) => void;
  /** The pill's own. */
  indicatorTestID: string;
  /** Fades the pill out where it is, on its own spring (Plan Detail's today, whose ring takes its place). */
  indicatorFaded?: boolean;
};

/**
 * The row inside the tab bar's capsule, with its active pill: the row
 * carries all the capsule's inset, and the pill and the items are both its
 * children, so the pill's `left`/`top` and an item's `onLayout` resolve in
 * one frame and never drift apart. The pill springs to `activeLayout`
 * (`useTabIndicator`), the tab bar's own height and round, a point above
 * the inset to sit true within the capsule's edge. The tab bar's tabs and
 * Plan Detail's days both sit in it.
 */
export function TabRow({
  activeLayout,
  children,
  pointerEvents = "auto",
  style,
  onLayout,
  indicatorTestID,
  indicatorFaded = false,
}: TabRowProps) {
  const theme = useTheme();
  const indicatorStyle = useTabIndicator(activeLayout, indicatorFaded);
  return (
    <Animated.View pointerEvents={pointerEvents} onLayout={onLayout} style={[styles.row, style]}>
      <Animated.View
        testID={indicatorTestID}
        style={[
          styles.indicator,
          { backgroundColor: theme.colors.tabActiveBackground },
          indicatorStyle,
        ]}
      />
      {children}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  row: {
    flex: 1,
    flexDirection: "row",
    paddingHorizontal: CAPSULE_H_PADDING,
    paddingVertical: CAPSULE_V_PADDING,
  },
  indicator: {
    position: "absolute",
    left: 0,
    top: CAPSULE_V_PADDING - 1,
    height: TAB_HEIGHT,
    borderRadius: TAB_PILL_RADIUS,
  },
});
