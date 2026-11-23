import { StyleSheet } from "react-native";
import Animated, { useAnimatedStyle, type SharedValue } from "react-native-reanimated";

import { useTheme } from "@/theme";
import { skyNow } from "../logic/rise-feel";
import type { RiseGame } from "../logic/rise-rules";

/**
 * The board's sky carried up past its top edge, to the top of the screen:
 * behind whatever sits over the board, the sky at the strength the board
 * draws it at its top (`skyNow`), deepening with each balloon saved — so the
 * tint runs full bleed, with no seam where the board starts.
 */
export function RiseSky({ game }: { game: SharedValue<RiseGame> }) {
  const { colors } = useTheme();
  const strength = useAnimatedStyle(() => ({ opacity: skyNow(game.get()) }));
  return (
    <Animated.View
      testID="rise-sky"
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[StyleSheet.absoluteFill, { backgroundColor: colors.riseSky }, strength]}
    />
  );
}
