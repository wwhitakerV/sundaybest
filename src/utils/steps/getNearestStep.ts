/**
 * The step nearest a point `x` along a track `width` long that holds `count`
 * evenly spaced steps, its first at 0 and its last at `width`; a point past
 * either end is that end's step. The first step while the track is unmeasured.
 */
export function getNearestStep(x: number, width: number, count: number): number {
  "worklet";
  if (width <= 0 || count <= 1) return 0;
  const step = Math.round((x / width) * (count - 1));
  return Math.min(count - 1, Math.max(0, step));
}
