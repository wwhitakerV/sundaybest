import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";

import PaintArt from "../../../assets/paint-band.svg";

/** The wordmark's paint, width to height (179 by 22): a box this shape draws it undistorted. */
export const PAINT_BAND_RATIO = 179 / 22;

export type PaintStrokeProps = {
  /** The paint's colour, from the theme. */
  color: string;
  /** Its box: the stroke is drawn stretched to fill it. */
  style?: StyleProp<ViewStyle>;
  testID?: string;
};

/**
 * The SundayBest brush stroke — the wordmark's own paint, clipped to the same
 * band (assets/paint-band.svg, from assets/sb-wordmark.svg) — in one colour,
 * stretched to its box, laid behind words as the wordmark's letters sit on
 * its paint. In a box of `PAINT_BAND_RATIO` it's the wordmark's paint
 * exactly. Decoration only: never read aloud.
 */
export function PaintStroke({ color, style, testID }: PaintStrokeProps) {
  return (
    <View
      testID={testID}
      style={style}
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <PaintArt
        width="100%"
        height="100%"
        preserveAspectRatio="none"
        color={color}
        style={styles.art}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  art: { flex: 1 },
});
