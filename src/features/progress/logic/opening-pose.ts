import { motion } from "@/theme";

const { riseFrom } = motion.finishIntro;

export type OpeningPoseInput = {
  /** How far it has risen from the screen's foot (0–1). */
  rise: number;
  /** How far it has settled from the screen's middle into its place (0–1). */
  settle: number;
  /** It rises straight into its place, never settling after. */
  inPlace: boolean;
  /** From its place's middle to the screen's middle, in points. */
  away: { x: number; y: number };
  /** Half the screen's height: from the screen's middle to its foot. */
  below: number;
  /** Its size in its place, and the size it's drawn at (its largest). */
  size: number;
  large: number;
};

/**
 * Where a finish page's planet is in its opening, from its place: how far
 * across and down (`x`, `y`, points) and how large against the size it's
 * drawn at (`scale`). It rises from the screen's foot, growing as it comes —
 * to the screen's middle at its largest, then settles into its place at its
 * size; or, `inPlace`, straight into its place at its size.
 */
export function openingPose({
  rise,
  settle,
  inPlace,
  away,
  below,
  size,
  large,
}: OpeningPoseInput): { x: number; y: number; scale: number } {
  "worklet";
  const grown = riseFrom + (1 - riseFrom) * rise;
  if (inPlace) return { x: 0, y: (away.y + below) * (1 - rise), scale: grown };
  const shown = large > 0 ? large * (1 + (size / large - 1) * settle) * grown : 0;
  return {
    x: away.x * (1 - settle),
    y: away.y * (1 - settle) + below * (1 - rise),
    scale: large > 0 ? shown / large : 1,
  };
}
