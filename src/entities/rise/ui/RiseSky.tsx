import { Canvas, LinearGradient, Rect, Skia, vec } from "@shopify/react-native-skia";
import { useEffect, useMemo } from "react";
import { StyleSheet } from "react-native";
import Animated, {
  Easing,
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";

import { motion, useTheme } from "@/theme";
import { skyStrength } from "../logic/rise-feel";

export type RiseSkyProps = {
  /** Balloons saved into it so far: each steps it a shade darker (`skyStrength`). */
  saved: number;
  width: number;
  /** Where, from its top, the sky has faded to nothing: the line. */
  fadeTo: number;
  /** How far down it holds its full shade before it starts to fade (what sits over the board). */
  solidTo?: number;
  testID?: string;
};

/**
 * RISE's sky: the one thing that paints it, behind everything, full bleed
 * from its top — its full shade down to `solidTo`, fading to nothing at the
 * line (`fadeTo`). Boards draw no sky of their own, so there's nothing for it
 * to line up with, and nothing to glitch. A picture drawn once; the only
 * thing that ever changes is its shade, eased a step darker for each balloon
 * saved (`motion.riseSky`).
 */
export function RiseSky({ saved, width, fadeTo, solidTo = 0, testID = "rise-sky" }: RiseSkyProps) {
  const { colors } = useTheme();
  const shade = useSharedValue(skyStrength(saved));
  useEffect(() => {
    shade.set(
      withTiming(skyStrength(saved), {
        duration: motion.riseSky.stepMs,
        easing: Easing.out(Easing.quad),
        reduceMotion: ReduceMotion.System,
      }),
    );
  }, [saved, shade]);
  const shown = useAnimatedStyle(() => ({ opacity: shade.get() }));

  const height = Math.max(1, fadeTo);
  const { sky, clear } = useMemo(() => {
    const full = Skia.Color(colors.riseSky);
    const none = Float32Array.from(full);
    none[3] = 0;
    return { sky: full, clear: none };
  }, [colors.riseSky]);
  const hold = Math.min(1, Math.max(0, solidTo / height));

  return (
    <Animated.View
      testID={testID}
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[styles.sky, { height }, shown]}
    >
      <Canvas style={{ width, height }}>
        <Rect x={0} y={0} width={width} height={height}>
          <LinearGradient
            start={vec(0, 0)}
            end={vec(0, height)}
            colors={[sky, sky, clear]}
            positions={[0, hold, 1]}
          />
        </Rect>
      </Canvas>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  sky: { position: "absolute", top: 0, left: 0, right: 0 },
});
