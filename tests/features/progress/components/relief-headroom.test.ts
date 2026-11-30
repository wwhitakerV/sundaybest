import { grownParts, sculptureRecipe } from "@/entities/sculpture";
import { RELIEF_CHANNELS } from "@/features/progress/components/draw-relief";
import { reliefStrength } from "@/features/progress/logic/relief-strength";
import { partMarks, reliefLayout, type ReliefMark } from "@/features/progress/logic/relief-marks";
import { GALLERY_PLANS } from "@/features/progress/logic/sculpture-gallery";

/**
 * The relief is an 8-bit image: each channel holds heights up to 1 and cuts
 * anything higher flat. A cut formation loses its shape — it looks to shrink
 * back as later ones pile on. So a finished plan, every step done on every
 * day, must stay under the ceiling in every channel.
 *
 * Measured from the very marks the relief is drawn with (`partMarks`), on a
 * coarse grid, each counted at its full height wherever it touches a cell.
 */
const LAYOUT = reliefLayout(128);
const { width: W, height: H } = LAYOUT;
const STEPS = ["read", "scripture", "pray", "reflect", "quickCheck"] as const;

type Point = { x: number; y: number };

function distance(px: number, py: number, a: Point, b: Point): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const t = Math.max(
    0,
    Math.min(1, ((px - a.x) * dx + (py - a.y) * dy) / (dx * dx + dy * dy || 1)),
  );
  return Math.hypot(px - a.x - t * dx, py - a.y - t * dy);
}

function inside(px: number, py: number, polygon: readonly Point[]): boolean {
  let within = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i, i += 1) {
    const a = polygon[i] ?? { x: 0, y: 0 };
    const b = polygon[j] ?? a;
    if (a.y > py !== b.y > py && px < ((b.x - a.x) * (py - a.y)) / (b.y - a.y) + a.x) {
      within = !within;
    }
  }
  return within;
}

function covers(mark: ReliefMark, x: number, y: number): boolean {
  if (mark.kind === "fill") return inside(x, y, mark.points);
  const reach = mark.width / 2 + 0.5;
  return mark.points.slice(1).some((to, i) => distance(x, y, mark.points[i] ?? to, to) <= reach);
}

/** Adds the mark's height to every cell it covers, wrapped round as it's drawn. */
function raise(grid: Float32Array, mark: ReliefMark, gain: number) {
  for (const turn of [-1, 0, 1]) {
    const shifted = { ...mark, points: mark.points.map((p) => ({ x: p.x + turn * W, y: p.y })) };
    const xs = shifted.points.map((p) => p.x);
    const ys = shifted.points.map((p) => p.y);
    const pad = mark.width / 2 + 1;
    const x0 = Math.max(0, Math.floor(Math.min(...xs) - pad));
    const x1 = Math.min(W - 1, Math.ceil(Math.max(...xs) + pad));
    const y0 = Math.max(0, Math.floor(Math.min(...ys) - pad));
    const y1 = Math.min(H - 1, Math.ceil(Math.max(...ys) + pad));
    for (let y = y0; y <= y1; y += 1) {
      for (let x = x0; x <= x1; x += 1) {
        if (covers(shifted, x + 0.5, y + 0.5)) {
          grid[y * W + x] = (grid[y * W + x] ?? 0) + mark.alpha * gain;
        }
      }
    }
  }
}

/** The highest each channel stands, for a plan finished at `days`. */
function peaks(planId: string, days: number, marks = 350): number[] {
  const recipe = sculptureRecipe({ planId, lengthDays: days, version: 1, marks });
  const strength = reliefStrength(marks);
  const all = Object.fromEntries(Array.from({ length: days }, (_, i) => [i + 1, STEPS]));
  const channels = [0, 1, 2].map(() => new Float32Array(W * H));
  for (const part of grownParts(recipe, all)) {
    const { channel, gain } = RELIEF_CHANNELS[part.step];
    const grid = channels[channel];
    if (grid) for (const mark of partMarks(part, LAYOUT)) raise(grid, mark, gain * strength);
  }
  return channels.map((grid) => Math.max(...grid));
}

describe("the relief's headroom", () => {
  it("measures something: a finished plan raises every channel", () => {
    for (const peak of peaks(GALLERY_PLANS[0] ?? "", 7)) expect(peak).toBeGreaterThan(0.2);
  });

  it.each(GALLERY_PLANS)(
    "never cuts a finished plan's formations flat, at any length (%s)",
    (planId) => {
      for (const days of [1, 4, 7]) {
        for (const peak of peaks(planId, days)) expect(peak).toBeLessThan(0.95);
      }
    },
  );

  it.each(GALLERY_PLANS.slice(0, 4))(
    "never cuts them flat at the most marks the gallery allows, drawn at its strength (%s)",
    (planId) => {
      for (const days of [1, 7]) {
        for (const peak of peaks(planId, days, 700)) expect(peak).toBeLessThan(0.95);
      }
    },
  );
});
