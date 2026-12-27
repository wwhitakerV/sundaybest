// Cut from src/entities/rise/logic/rise-demo.ts (2026-12-26): only Home's live preview
// (`use-rise-autoplay.ts`) used them. To restore it, put them back in that file.
import { loopAround, scribbleOver } from "./rise-demo";

/**
 * The side the preview crosses out on each: the wrong one three times (Turtle,
 * Steam, Shark) and the right one three times — a burst (Sun, Spider, Snow).
 */
export const RISE_DEMO_MARKS = [0, 0, 1, 1, 1, 1];

/**
 * How the preview crosses each out, a different mark in a different place on
 * each, as different people would: each a list of strokes, the pen lifted
 * between them, each stroke its points as shares of the balloon's half-width
 * (x) and half-height (y) from its middle — a two-stroke X high on the left,
 * two long diagonals right across it, a circle right of its middle, one slash
 * corner to corner, a frantic scribble over the whole balloon, and a small X
 * low on its right.
 */
export const RISE_DEMO_STROKES: readonly (readonly number[])[][] = [
  [
    [-0.6, -0.6, 0.05, 0.02],
    [0.05, -0.6, -0.6, 0.02],
  ],
  [
    [-0.78, -0.32, 0.6, 0.58],
    [-0.55, -0.7, 0.82, 0.22],
  ],
  [loopAround(0.2, -0.12, 0.34, 0.3, 16)],
  [[-0.55, 0.45, 0.6, -0.5]],
  [scribbleOver(9)],
  [
    [0, 0.05, 0.62, 0.6],
    [0.62, 0.05, 0, 0.6],
  ],
];
