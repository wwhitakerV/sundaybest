import { useId } from "react";
import { StyleSheet, View } from "react-native";
import Svg, { Defs, LinearGradient, Rect, Stop } from "react-native-svg";

import { useTheme } from "@/theme";
import { clampUnit } from "@/utils/motion/clampUnit";

/** By default the last fifth is solid, so nothing ever shows at the very edge. */
const DEFAULT_SOLID_RATIO = 0.2;

/** How opaque a fade is at a point down its height (`at` 0–1, top to bottom). */
export type FadeStop = { at: number; opacity: number };

export type BottomFadeProps = {
  /** How tall the fade is, measured up from its container's bottom edge. */
  height: number;
  /**
   * How much of that, at the bottom, is fully opaque. The ramp runs above it,
   * so content is completely gone before the container's edge and a clipping
   * edge can never show through.
   */
  solidHeight?: number;
  /** How opaque its solid end is: 1, unless it's a page edge (`edgeFade.peak`). */
  peak?: number;
  /** Its whole curve, in place of the straight ramp `solidHeight` and `peak` draw. */
  stops?: readonly FadeStop[];
  testID?: string;
};

/**
 * Dissolves whatever sits beneath it into the page background toward the
 * bottom of its container — for content that deliberately runs out of view.
 * Absolutely positioned; place it after the content inside a positioned
 * parent. Never takes touches.
 */
export function BottomFade({
  height,
  solidHeight = height * DEFAULT_SOLID_RATIO,
  peak = 1,
  stops,
  testID,
}: BottomFadeProps) {
  const theme = useTheme();
  // Unique per instance: SVG gradient ids are document-global on some renderers.
  const gradientId = `bottom-fade-${useId()}`;
  const solidFrom = height > 0 ? clampUnit(1 - solidHeight / height) : 1;
  const curve = stops ?? [
    { at: 0, opacity: 0 },
    { at: solidFrom, opacity: peak },
    { at: 1, opacity: peak },
  ];

  return (
    <View testID={testID} pointerEvents="none" style={[styles.fade, { height }]}>
      {/* A number, not "100%": the SVG keeps its first size when its box later grows. */}
      <Svg width="100%" height={height}>
        <Defs>
          <LinearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            {curve.map(({ at, opacity }, index) => (
              <Stop
                // The stops are fixed for a fade; their order is their identity.
                key={index}
                offset={at}
                stopColor={theme.colors.background}
                stopOpacity={opacity}
              />
            ))}
          </LinearGradient>
        </Defs>
        <Rect width="100%" height="100%" fill={`url(#${gradientId})`} />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  fade: { position: "absolute", left: 0, right: 0, bottom: 0 },
});
