import {
  BlurMask,
  Canvas,
  Group,
  Image,
  Oval,
  Path,
  Skia,
  SweepGradient,
  useImage,
  vec,
} from "@shopify/react-native-skia";
import { useIsFocused } from "expo-router";
import { useEffect, useMemo } from "react";
import {
  Easing,
  cancelAnimation,
  useDerivedValue,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";

import { useReduceMotion } from "@/core/accessibility/use-reduce-motion";
import { motion, useTheme } from "@/theme";
import PLAN_OBJECT from "../../../../assets/images/progress/plan-object.png";

/** The object's own proportions: a hand-made form, a touch taller than it's wide (1659 × 1689 in its image). */
export const PLAN_OBJECT_ASPECT = 845 / 830;
/**
 * The light: its fine bright line; its glow round it, and the glow it casts
 * on the stone's face inside the edge; how quickly it rises at the top and
 * how far its end fades (of the circle), so neither end is a hard stop; and
 * how much the glow breathes.
 */
const LIGHT = {
  line: 1.6,
  glow: 9,
  glowBlur: 7,
  spill: 18,
  spillBlur: 14,
  rise: 0.012,
  fade: 0.06,
  breathe: 0.18,
};
/** Its shadow on the card: down and to the right of a light from the upper left, soft, faint. */
const SHADOW = { dx: 6, dy: 12, blur: 16, opacity: 0.16, drift: 3 };

export type PlanObjectProps = {
  /** How much of its edge is lit red (0–1). */
  lit: number;
  /** Its width; its height follows its own proportions. */
  size: number;
  testID?: string;
};

/**
 * SundayBest's plan object: a rough white form, sitting on the card in its
 * own soft shadow, a fine red light travelling clockwise round its edge from
 * the top as the plan's done (`lit`) — glowing, spilling a little onto its
 * face, fading where it ends. The light breathes and the shadow drifts, so
 * slowly it's felt more than seen (`motion.planObject`); still under Reduce
 * Motion, and while Progress isn't on screen. The object never changes:
 * only its light does.
 */
export function PlanObject({ lit, size, testID = "plan-object" }: PlanObjectProps) {
  const { colors } = useTheme();
  const image = useImage(PLAN_OBJECT);
  const reduceMotion = useReduceMotion();
  const focused = useIsFocused();
  const room = SHADOW.dx + SHADOW.blur * 2;
  const width = size;
  const height = size * PLAN_OBJECT_ASPECT;
  const oval = useMemo(() => Skia.XYWHRect(room, room, width, height), [room, width, height]);
  const centre = vec(room + width / 2, room + height / 2);
  const face = useMemo(() => Skia.PathBuilder.Make().addOval(oval).detach(), [oval]);
  const share = Math.min(1, Math.max(0, lit));

  // Clockwise from the top, round the object's very edge.
  const arc = useMemo(
    () =>
      share > 0
        ? Skia.PathBuilder.Make()
            .addArc(
              Skia.XYWHRect(oval.x + 0.5, oval.y + 0.5, oval.width - 1, oval.height - 1),
              -90,
              360 * share,
            )
            .detach()
        : null,
    [oval, share],
  );
  const light = useMemo(() => {
    const red = Skia.Color(colors.accent);
    const gone = Float32Array.from(red);
    gone[3] = 0;
    const rise = Math.min(LIGHT.rise, share / 4);
    const fadeFrom = Math.max(rise, share - LIGHT.fade);
    return share >= 1
      ? { colors: [red, red], positions: [0, 1] }
      : { colors: [gone, red, red, gone, gone], positions: [0, rise, fadeFrom, share, 1] };
  }, [colors.accent, share]);
  const shadow = useMemo(() => {
    const ink = Float32Array.from(Skia.Color(colors.text));
    ink[3] = SHADOW.opacity;
    return ink;
  }, [colors.text]);

  const breath = useSharedValue(0);
  const drift = useSharedValue(0);
  const moving = focused && !reduceMotion;
  useEffect(() => {
    if (!moving) {
      cancelAnimation(breath);
      cancelAnimation(drift);
      return;
    }
    const ease = Easing.inOut(Easing.sin);
    breath.set(
      withRepeat(withTiming(1, { duration: motion.planObject.breatheMs, easing: ease }), -1, true),
    );
    drift.set(
      withRepeat(withTiming(1, { duration: motion.planObject.driftMs, easing: ease }), -1, true),
    );
    return () => {
      cancelAnimation(breath);
      cancelAnimation(drift);
    };
  }, [moving, breath, drift]);
  const glowOpacity = useDerivedValue(() => 0.5 + LIGHT.breathe * breath.get());
  const spillOpacity = useDerivedValue(() => 0.16 + LIGHT.breathe * 0.5 * breath.get());
  const shadowShift = useDerivedValue(() => [
    { translateX: SHADOW.dx + SHADOW.drift * (drift.get() - 0.5) },
    { translateY: SHADOW.dy - SHADOW.drift * 0.5 * (drift.get() - 0.5) },
  ]);

  const sweep = (
    <SweepGradient
      c={centre}
      colors={light.colors}
      positions={light.positions}
      // A sweep starts at 3 o'clock: turned a quarter back, it starts at the top, with the light.
      transform={[{ rotate: -Math.PI / 2 }]}
      origin={centre}
    />
  );

  return (
    <Canvas
      testID={testID}
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{ width: width + room * 2, height: height + room * 2, margin: -room }}
    >
      <Group transform={shadowShift}>
        <Oval rect={oval} color={shadow}>
          <BlurMask blur={SHADOW.blur} style="normal" />
        </Oval>
      </Group>
      {/* Clipped to its own edge: nothing of its image's corners ever shows on the card. */}
      {image && (
        <Group clip={face}>
          <Image image={image} rect={oval} fit="fill" />
        </Group>
      )}
      {arc && (
        <>
          {/* The light it casts on the stone's face, just inside the edge. */}
          <Group clip={face} opacity={spillOpacity}>
            <Path path={arc} style="stroke" strokeWidth={LIGHT.spill}>
              {sweep}
              <BlurMask blur={LIGHT.spillBlur} style="normal" />
            </Path>
          </Group>
          <Path path={arc} style="stroke" strokeWidth={LIGHT.glow} opacity={glowOpacity}>
            {sweep}
            <BlurMask blur={LIGHT.glowBlur} style="normal" />
          </Path>
          <Path path={arc} style="stroke" strokeWidth={LIGHT.line} strokeCap="round">
            {sweep}
          </Path>
        </>
      )}
    </Canvas>
  );
}
