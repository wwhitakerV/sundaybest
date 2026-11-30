/** A point on the relief, in pixels. */
export type ReliefPoint = { x: number; y: number };

/** The unit normal to a polyline at each of its points: across it, to its left. */
function normals(points: readonly ReliefPoint[]): ReliefPoint[] {
  return points.map((_, index) => {
    const before = points[Math.max(0, index - 1)] ?? points[index];
    const after = points[Math.min(points.length - 1, index + 1)] ?? points[index];
    const dx = (after?.x ?? 0) - (before?.x ?? 0);
    const dy = (after?.y ?? 0) - (before?.y ?? 0);
    const length = Math.hypot(dx, dy) || 1;
    return { x: -dy / length, y: dx / length };
  });
}

/** A polyline set `offset` pixels to its side — or, with `offsets`, each point by its own. */
export function offsetPoints(
  points: readonly ReliefPoint[],
  offset: number | ((index: number) => number),
): ReliefPoint[] {
  const across = normals(points);
  return points.map((point, index) => {
    const normal = across[index] ?? { x: 0, y: 0 };
    const by = typeof offset === "number" ? offset : offset(index);
    return { x: point.x + normal.x * by, y: point.y + normal.y * by };
  });
}

/** A polyline's length, in pixels. */
function lengthOf(points: readonly ReliefPoint[]): number {
  return points.slice(1).reduce((sum, to, index) => {
    const from = points[index] ?? to;
    return sum + Math.hypot(to.x - from.x, to.y - from.y);
  }, 0);
}

/** The point `at` (0–1) of the way along a polyline, by its length, and its direction there. */
export function along(
  points: readonly ReliefPoint[],
  at: number,
): { point: ReliefPoint; direction: ReliefPoint } {
  let left = Math.max(0, Math.min(1, at)) * lengthOf(points);
  for (let index = 1; index < points.length; index += 1) {
    const from = points[index - 1] ?? { x: 0, y: 0 };
    const to = points[index] ?? from;
    const piece = Math.hypot(to.x - from.x, to.y - from.y);
    const direction = { x: (to.x - from.x) / (piece || 1), y: (to.y - from.y) / (piece || 1) };
    if (left <= piece || index === points.length - 1) {
      const t = piece > 0 ? Math.min(1, left / piece) : 0;
      return {
        point: { x: from.x + (to.x - from.x) * t, y: from.y + (to.y - from.y) * t },
        direction,
      };
    }
    left -= piece;
  }
  const only = points[0] ?? { x: 0, y: 0 };
  return { point: only, direction: { x: 1, y: 0 } };
}

/**
 * A polyline walked at even steps about `every` pixels apart — never fewer
 * than `least` of them, however short it is — each with its direction.
 */
export function walk(
  points: readonly ReliefPoint[],
  every: number,
  least: number,
): { point: ReliefPoint; direction: ReliefPoint }[] {
  const count = Math.max(least, Math.round(lengthOf(points) / Math.max(1, every)) + 1);
  return Array.from({ length: count }, (_, index) => along(points, index / (count - 1)));
}

/** A direction turned by `angle` radians. */
export function turned(direction: ReliefPoint, angle: number): ReliefPoint {
  return {
    x: direction.x * Math.cos(angle) - direction.y * Math.sin(angle),
    y: direction.x * Math.sin(angle) + direction.y * Math.cos(angle),
  };
}
