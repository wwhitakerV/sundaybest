import { StyleSheet, View } from "react-native";

import { useTheme } from "@/theme";

/** A fingertip's size, and its pale rim, so it reads on the red balloons and the white board alike. */
const TIP = 44;
const RIM = 3;
/** How see-through it is: the paint shows through it, as a touch indicator's does. */
const FILL_OPACITY = 0.28;

/**
 * Where a finger is on a still of the game (Home's key art, the practice coach): a soft,
 * see-through dot with a pale rim, at the end of the stroke it painted.
 * Decoration only: VoiceOver passes over it.
 */
export function RiseFingertip({ x, y }: { x: number; y: number }) {
  const theme = useTheme();
  return (
    <View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[
        styles.tip,
        { left: x - TIP / 2, top: y - TIP / 2, borderColor: theme.colors.background },
      ]}
    >
      <View style={[styles.fill, { backgroundColor: theme.colors.text }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  tip: {
    position: "absolute",
    width: TIP,
    height: TIP,
    borderRadius: TIP / 2,
    borderWidth: RIM,
    overflow: "hidden",
  },
  fill: { flex: 1, opacity: FILL_OPACITY },
});
