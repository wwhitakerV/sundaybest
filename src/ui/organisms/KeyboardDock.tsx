import { useContext, type ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import Animated, { interpolate, useAnimatedStyle } from "react-native-reanimated";
import { SafeAreaInsetsContext } from "react-native-safe-area-context";

import { useKeyboardLift } from "@/hooks/use-keyboard-lift";
import { controlHeight, space } from "@/theme";
import { DockTint } from "./DockTint";
import { FLOATING_NAV_BAR, getFloatingNavBarBottom } from "./floatingNavBar";
import { getKeyboardDock } from "./keyboard-dock-geometry";

/** What's beside the field, and the gap before it. */
const ASIDE_ROOM = controlHeight.headerButton + space[10];
/** It fades in over the last of the change, once there's room for it. */
const ASIDE_FADES_FROM = 0.5;

export type KeyboardDockProps = {
  /** What it holds, filling its height: a search field (`SearchField` `fills`). */
  children: ReactNode;
  /** A header button beside it while it's on the keys: the way to put them away. */
  aside: ReactNode;
  /** The keyboard's up: `aside` can be pressed, and VoiceOver finds it. */
  typing: boolean;
  /** Floated just over it and riding with it: what the field has to say. */
  notice?: ReactNode;
  testID: string;
};

/**
 * A field that lives at a page's foot. At rest it's the tab bar's twin — its
 * place, height, sides and tint — so it holds its own over whatever the page
 * scrolls beneath it. On the keyboard it settles into the slimmer, wider
 * shape every search there has (`KeyboardBar`), with a close beside it. One
 * movement, frame by frame with the keys, on the UI thread.
 *
 * For a search that only ever opens with the keyboard up, use `KeyboardBar`.
 */
export function KeyboardDock({ children, aside, typing, notice, testID }: KeyboardDockProps) {
  const insetBottom = useContext(SafeAreaInsetsContext)?.bottom ?? 0;
  const restBottom = getFloatingNavBarBottom(insetBottom);
  const lift = useKeyboardLift();

  const riding = useAnimatedStyle(() => ({
    transform: [{ translateY: -getKeyboardDock(lift.get(), restBottom).rise }],
  }));
  const shape = useAnimatedStyle(() => {
    const { height, outset } = getKeyboardDock(lift.get(), restBottom);
    return { minHeight: height, marginHorizontal: -outset };
  });
  const asideStyle = useAnimatedStyle(() => {
    const { onKeys } = getKeyboardDock(lift.get(), restBottom);
    return {
      width: ASIDE_ROOM * onKeys,
      opacity: interpolate(onKeys, [ASIDE_FADES_FROM, 1], [0, 1], "clamp"),
    };
  });

  return (
    <Animated.View
      testID={testID}
      pointerEvents="box-none"
      style={[styles.dock, { bottom: restBottom }, riding]}
    >
      <DockTint testID={`${testID}-tint`} insetBottom={insetBottom} />
      <Animated.View pointerEvents="box-none" style={[styles.row, shape]}>
        <View style={styles.field}>{children}</View>
        <Animated.View
          pointerEvents={typing ? "box-none" : "none"}
          accessibilityElementsHidden={!typing}
          style={[styles.aside, asideStyle]}
        >
          {aside}
        </Animated.View>
        {notice && (
          <View testID={`${testID}-notice`} pointerEvents="box-none" style={styles.notice}>
            {notice}
          </View>
        )}
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  dock: {
    position: "absolute",
    left: FLOATING_NAV_BAR.sideMargin,
    right: FLOATING_NAV_BAR.sideMargin,
  },
  row: { flexDirection: "row" },
  field: { flex: 1 },
  // Held to its end as the room for it opens.
  aside: { alignItems: "flex-end", justifyContent: "center" },
  notice: { position: "absolute", left: 0, right: 0, bottom: "100%", marginBottom: space[8] },
});
