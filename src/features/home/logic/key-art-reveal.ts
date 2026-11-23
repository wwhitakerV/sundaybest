import { pointAlong } from "@/utils/motion/pointAlong";

type Point = { x: number; y: number };

/** How far past the fingertip the paint shows as it goes on: about half the brush. */
export const REVEAL_AHEAD = 9;

/**
 * How far down the key art the paint shows, `progress` of the way through
 * its stroke: to just past the lowest the fingertip has been — it never runs
 * back up as the stroke turns — and, once done, the whole art (`height`).
 */
export function revealTo(path: readonly Point[], progress: number, height: number): number {
  "worklet";
  if (progress >= 1) return height;
  const last = path.length - 1;
  const reached = Math.max(0, progress) * last;
  let lowest = pointAlong(path, progress).y;
  for (let i = 0; i <= Math.min(last, Math.floor(reached)); i += 1) {
    lowest = Math.max(lowest, path[i]!.y);
  }
  return lowest + REVEAL_AHEAD;
}
