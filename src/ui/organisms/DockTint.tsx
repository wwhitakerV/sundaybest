import { StyleSheet, View } from "react-native";

import { BarFade } from "./BarFade";
import { getBarFade } from "./bar-fade";
import { FLOATING_NAV_BAR, getFloatingNavBarBottom } from "./floatingNavBar";

export type DockTintProps = {
  /** The safe area's bottom inset: the bar's pill sits where every bar's does from it. */
  insetBottom: number;
  testID?: string;
};

/**
 * The page's fade behind a floating bar — the tab bar's, every other bar's
 * and the dock's alike (`BarFade`): edge to edge, from the screen's bottom
 * edge to a little above the pill, so what scrolls under it dissolves
 * through the bar rather than stopping at a line.
 *
 * Place it first inside the bar's own box (in from the sides by
 * `sideMargin`, its bottom at the pill's bottom); it reaches out from there.
 */
export function DockTint({ insetBottom, testID }: DockTintProps) {
  const { height } = getBarFade(insetBottom);

  return (
    <View
      {...(testID && { testID })}
      pointerEvents="none"
      style={[styles.tint, { bottom: -getFloatingNavBarBottom(insetBottom), height }]}
    >
      <BarFade insetBottom={insetBottom} />
    </View>
  );
}

const styles = StyleSheet.create({
  tint: {
    position: "absolute",
    left: -FLOATING_NAV_BAR.sideMargin,
    right: -FLOATING_NAV_BAR.sideMargin,
  },
});
