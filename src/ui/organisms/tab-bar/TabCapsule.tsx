import type { ReactNode } from "react";
import { StyleSheet, type StyleProp, type ViewStyle } from "react-native";
import Animated, { type AnimatedStyle } from "react-native-reanimated";

import { useTheme } from "@/theme";
import { CAPSULE_BORDER_WIDTH, CAPSULE_HEIGHT, CAPSULE_RADIUS } from "./tab-bar-geometry";

export type TabCapsuleProps = {
  children: ReactNode;
  /** Its place and its motion where it's used: the tab bar's gathering, a page's bar's room. */
  style?: StyleProp<AnimatedStyle<ViewStyle>>;
  testID?: string;
};

/**
 * The tab bar's capsule — the page's white, its hairline edge, its height
 * and round — drawn once for every bar that sits where the tab bar does
 * (the tab bar itself, Plan Detail's days), so they're always the same.
 */
export function TabCapsule({ children, style, testID }: TabCapsuleProps) {
  const theme = useTheme();
  return (
    <Animated.View
      testID={testID}
      style={[
        styles.capsule,
        { backgroundColor: theme.colors.background, borderColor: theme.colors.hairline },
        style,
      ]}
    >
      {children}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  capsule: {
    height: CAPSULE_HEIGHT,
    borderRadius: CAPSULE_RADIUS,
    borderWidth: CAPSULE_BORDER_WIDTH,
  },
});
