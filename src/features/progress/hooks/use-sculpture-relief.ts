import type { SkShader } from "@shopify/react-native-skia";
import { useEffect, useMemo } from "react";
import { Easing, useSharedValue, withTiming, type SharedValue } from "react-native-reanimated";

import type { SculpturePart } from "@/entities/sculpture";
import { motion } from "@/theme";
import { RELIEF_UNSCALE, RELIEF_WIDTH, makeRelief } from "../components/draw-relief";
import { useKeptShaders } from "./use-kept-shaders";

/** A bare relief's width: nothing on it, so the least that's still an image. */
const BARE_WIDTH = 16;

/** No parts: the bare plaster, no formations at all. */
const NONE: readonly SculpturePart[] = [];

export type SculptureRelief = {
  from: SkShader;
  to: SkShader;
  width: number;
  height: number;
  /** What the shader multiplies each channel by, to read its heights back at full size. */
  unscale: number[];
  /** How far the newest formations have grown (0–1). */
  grow: SharedValue<number>;
};

/**
 * Which relief some parts make, at a width: the same grown parts always make
 * the same relief, so a stage's relief is the next one's to grow from,
 * never made twice.
 */
function keyOf(parts: readonly SculpturePart[], width: number, strength: number): string {
  const start = parts[0]?.path[0];
  return `${width}|${strength}|${start?.lon ?? 0}|${start?.lat ?? 0}|${parts.map((part) => `${part.day}${part.step}`).join(",")}`;
}

/**
 * A sculpture's relief, made only when its parts change — never as it turns:
 * the parts grown (`parts`), and what was there before (`grownFrom`), which
 * the newest grow out of over `motion.planObject.growMs`, once. With nothing
 * to grow from, or `still` (Reduce Motion), they're simply there. A new
 * `growKey` grows them again from `grownFrom` (the gallery's replay).
 */
export function useSculptureRelief(input: {
  parts: readonly SculpturePart[] | undefined;
  grownFrom: readonly SculpturePart[] | undefined;
  small: boolean;
  /** Reduce Motion; null until the phone has said, while the newest formations wait, ungrown. */
  still: boolean | null;
  growKey: number;
  /** How strongly its marks are drawn (`reliefStrength`). */
  strength: number;
}): SculptureRelief | null {
  const { parts = NONE, grownFrom, small, still, growKey, strength } = input;
  // The bare plaster needs no detail: a blank relief is black wherever it's read.
  const bare = parts.length === 0 && !grownFrom;
  const width = bare ? BARE_WIDTH : small ? RELIEF_WIDTH.small : RELIEF_WIDTH.full;
  const shaderOf = useKeptShaders();
  const to = useMemo(
    () => shaderOf(keyOf(parts, width, strength), () => makeRelief(parts, width, strength)),
    [shaderOf, parts, width, strength],
  );
  const from = useMemo(
    () =>
      grownFrom
        ? shaderOf(keyOf(grownFrom, width, strength), () => makeRelief(grownFrom, width, strength))
        : to,
    [shaderOf, grownFrom, to, width, strength],
  );
  const grow = useSharedValue(1);

  useEffect(() => {
    if (grownFrom && still === null) {
      grow.set(0);
      return;
    }
    if (still || !grownFrom) {
      grow.set(1);
      return;
    }
    grow.set(0);
    grow.set(
      withTiming(1, { duration: motion.planObject.growMs, easing: Easing.inOut(Easing.cubic) }),
    );
  }, [grow, grownFrom, to, still, growKey]);

  if (!to || !from) return null;
  // Each channel scaled back up by as much as it was drawn lower.
  const unscale = RELIEF_UNSCALE.map((value) => value / strength);
  return { from, to, width, height: width / 2, grow, unscale };
}
