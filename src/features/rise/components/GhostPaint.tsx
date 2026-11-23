import { useEffect, useMemo } from "react";
import { StyleSheet } from "react-native";
import { Canvas, Path, Skia } from "@shopify/react-native-skia";
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from "react-native-reanimated";

import { useReduceMotion } from "@/core/accessibility/use-reduce-motion";
import { RiseFingertip } from "@/entities/rise";
import { motion, useTheme } from "@/theme";
import { pointAlong } from "@/utils/motion/pointAlong";

type Point = { x: number; y: number };

/** The ghost paint's width, as a share of a balloon's: the game's own brush, about. */
const BRUSH_SHARE = 0.13;

export type GhostPaintProps = {
  scribble: Point[];
  balloonW: number;
  width: number;
  height: number;
};

/**
 * The coach showing the move on the frozen board: a fingertip scribbling the
 * game's white paint over the wrong answer, along `scribble`; the paint held
 * a beat, fading, and again (`motion.ghostPaint`). Painted and still under
 * Reduce Motion. Decoration: touches pass through to the board.
 */
export function GhostPaint({ scribble, balloonW, width, height }: GhostPaintProps) {
  const { colors } = useTheme();
  const reduceMotion = useReduceMotion();
  const progress = useSharedValue(1);
  const shown = useSharedValue(1);
  const path = useMemo(() => {
    const made = Skia.PathBuilder.Make();
    const [first, ...rest] = scribble;
    if (first) made.moveTo(first.x, first.y);
    for (const point of rest) made.lineTo(point.x, point.y);
    return made.detach();
  }, [scribble]);

  useEffect(() => {
    if (reduceMotion) {
      progress.set(1);
      shown.set(1);
      return;
    }
    const { strokeMs, holdMs, fadeMs, restMs } = motion.ghostPaint;
    progress.set(0);
    shown.set(1);
    progress.set(
      withRepeat(
        withSequence(
          withTiming(1, { duration: strokeMs, easing: Easing.inOut(Easing.quad) }),
          withDelay(holdMs + fadeMs + restMs, withTiming(0, { duration: 0 })),
        ),
        -1,
      ),
    );
    shown.set(
      withRepeat(
        withSequence(
          withDelay(strokeMs + holdMs, withTiming(0, { duration: fadeMs })),
          withDelay(restMs, withTiming(1, { duration: 0 })),
        ),
        -1,
      ),
    );
    return () => {
      cancelAnimation(progress);
      cancelAnimation(shown);
    };
  }, [reduceMotion, progress, shown]);

  const finger = useAnimatedStyle(() => {
    const at = pointAlong(scribble, progress.get());
    return {
      opacity: shown.get(),
      transform: [{ translateX: at.x }, { translateY: at.y }],
    };
  });

  return (
    <Animated.View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Canvas style={{ width, height }} pointerEvents="none">
        <Path
          path={path}
          style="stroke"
          strokeWidth={balloonW * BRUSH_SHARE}
          strokeCap="round"
          strokeJoin="round"
          color={colors.onAccent}
          start={0}
          end={progress}
          opacity={shown}
        />
      </Canvas>
      <Animated.View style={[styles.finger, finger]}>
        <RiseFingertip x={0} y={0} />
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  // A point the fingertip's centred on, moved along the scribble.
  finger: { position: "absolute", top: 0, left: 0, width: 0, height: 0, overflow: "visible" },
});
