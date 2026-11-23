type Point = { x: number; y: number };

/** Where on `path` a share `progress` (0–1) of the way along it is, by its points: worklet. */
export function pointAlong(path: readonly Point[], progress: number): Point {
  "worklet";
  if (path.length === 0) return { x: 0, y: 0 };
  const last = path.length - 1;
  const at = Math.min(last, Math.max(0, progress * last));
  const i = Math.min(last - 1, Math.floor(at));
  if (i < 0) return path[0]!;
  const a = path[i]!;
  const b = path[i + 1]!;
  const t = at - i;
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
}
