import { bounceWithin } from "@/utils/motion/bounceWithin";

/**
 * How much the open capsule stretches for each unit its spring overshoots
 * full width: the spring's ~5% overshoot becomes a stretch of about 2%.
 */
export const OPEN_STRETCH = 0.45;

/**
 * The tab bar capsule's width and stretch for its spring's `value` (0 open,
 * 1 gathered into its `circle`). Gathering in, an overshoot bounces back off
 * the circle. Opening, it can't run past full width (the floating button sits
 * beside it), and folded back off it, it struck full width twice — a double
 * stutter; so it holds there and stretches once instead, settling back.
 */
export function capsuleShape(
  value: number,
  minimized: boolean,
  open: number,
  circle: number,
): { width: number; scaleX: number } {
  "worklet";
  if (minimized) return { width: open - (open - circle) * bounceWithin(value), scaleX: 1 };
  const past = Math.max(0, -value);
  return {
    width: open - (open - circle) * Math.max(0, value),
    scaleX: 1 + past * OPEN_STRETCH,
  };
}
