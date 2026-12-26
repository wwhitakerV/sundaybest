/**
 * How far a colour spreading from `origin` must reach to cover the screen:
 * to its furthest corner. Worklet-safe.
 */
export function washReach(
  origin: { x: number; y: number },
  screen: { width: number; height: number },
): number {
  "worklet";
  const across = Math.max(origin.x, screen.width - origin.x);
  const down = Math.max(origin.y, screen.height - origin.y);
  return Math.hypot(across, down);
}
