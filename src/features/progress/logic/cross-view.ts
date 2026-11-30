import CRACK_PLATES from "../data/crack-plates.json";
import PLATE_GRID from "../data/crack-plate-grid.json";
import { pieceTransform } from "./plate-layout";

type Turn = { around: number; mirror: number; flip: number };
type Vec = [number, number, number];

/** How tall the cross stands at the heart of the broken shell, against the opened planet's radius. */
export const CROSS_HEIGHT = 1.25;
/** How much of the cross must show where the broken shell comes to rest. */
export const CROSS_SHOWN = 0.85;
/** How far a piece in its way is pushed aside at a time, and at most, against the opened radius. */
const PUSH_STEP = 0.15;
const PUSH_MOST = 1.2;
/** How many times the pieces in its way are pushed further before it's left as it is. */
const PUSH_ROUNDS = 8;
/** The cross's shape, against its height: its upright's half-width, and its arms' reach, top and foot. */
const CROSS = { stem: 0.07, arm: 0.33, barTop: 0.24, barFoot: 0.38 };
/** How finely the cross is sampled: points a line, top to foot. */
const SAMPLES = 20;
const TAU = Math.PI * 2;

/** Points across the cross's shape (against the opened radius, its middle the planet's). */
const CROSS_POINTS: readonly [number, number][] = (() => {
  const points: [number, number][] = [];
  const step = 1 / SAMPLES;
  for (let down = step / 2; down < 1; down += step) {
    for (let across = -CROSS.arm + step / 2; across < CROSS.arm; across += step) {
      const onBar = down >= CROSS.barTop && down <= CROSS.barFoot;
      if (Math.abs(across) <= CROSS.stem || onBar)
        points.push([across * CROSS_HEIGHT, (down - 0.5) * CROSS_HEIGHT]);
    }
  }
  return points;
})();

/** Which plate a place on the sphere is on, where the pieces first sat (as the shader's `onPiece`). */
function plateAt([x, y, z]: Vec, turn: Turn, spin: number, tilt: number): number {
  const length = Math.hypot(x, y, z) || 1;
  const c = Math.cos(-tilt);
  const s = Math.sin(-tilt);
  const nx = (x * c - y * s) / length;
  const ny = (x * s + y * c) / length;
  const lon = Math.atan2(nx, z / length) - spin;
  const lat = Math.asin(Math.max(-1, Math.min(1, ny)));
  const u = ((((turn.mirror * lon) / TAU + 0.5 + turn.around) % 1) + 1) % 1;
  const v = (turn.flip * lat) / Math.PI + 0.5;
  const column = Math.min(PLATE_GRID.width - 1, Math.floor(u * PLATE_GRID.width));
  const row = Math.min(PLATE_GRID.height - 1, Math.max(0, Math.floor(v * PLATE_GRID.height)));
  return parseInt(PLATE_GRID.cells[row * PLATE_GRID.width + column] ?? "0", 36);
}

/** A piece turned back: its turn's rows applied the other way (as the shader's `pieceUnturn`). */
function unturn(rows: number[], [x, y, z]: Vec): Vec {
  return [0, 1, 2].map(
    (k) => (rows[k] ?? 0) * x + (rows[3 + k] ?? 0) * y + (rows[6 + k] ?? 0) * z,
  ) as Vec;
}

/**
 * A piece set up for tracing the eye's line at any point of the screen (as
 * the shader's `tracePiece`): the line's start where the piece first sat, at
 * the screen's middle (`base`), and how it moves as the point moves across
 * (`across`) and down (`down`); the way it runs (`dir`); and the square round
 * the piece's middle on the screen that it never leaves.
 */
type Traced = {
  base: Vec;
  across: Vec;
  down: Vec;
  dir: Vec;
  x: number;
  y: number;
  reach: number;
};

function traced(
  plate: (typeof CRACK_PLATES)[number],
  turn: Turn,
  spin: number,
  tilt: number,
  push: number,
): Traced {
  const { rows, shift, pivot } = pieceTransform(plate, turn, spin, tilt, 1, push);
  const middle: Vec = [pivot[0] + shift[0], pivot[1] + shift[1], pivot[2] + shift[2]];
  const back = unturn(rows, [-middle[0], -middle[1], 4 - middle[2]]);
  return {
    base: [back[0] + pivot[0], back[1] + pivot[1], back[2] + pivot[2]],
    across: unturn(rows, [1, 0, 0]),
    down: unturn(rows, [0, 1, 0]),
    dir: unturn(rows, [0, 0, -1]),
    x: middle[0],
    y: middle[1],
    // Every point of a piece stays within this much of its middle, however it's turned.
    reach: 2 * Math.sin(Math.min(Math.PI, plate.spread) / 2),
  };
}

/** Whether piece `index` lies in front of the cross at (`sx`, `sy`): its outer face or its underside. */
function hides(piece: Traced, index: number, sx: number, sy: number, place: (at: Vec) => number) {
  if (Math.abs(sx - piece.x) > piece.reach || Math.abs(sy - piece.y) > piece.reach) return false;
  const { base, across, down, dir } = piece;
  const ox = base[0] + across[0] * sx + down[0] * sy;
  const oy = base[1] + across[1] * sx + down[1] * sy;
  const oz = base[2] + across[2] * sx + down[2] * sy;
  const b = ox * dir[0] + oy * dir[1] + oz * dir[2];
  const meets = b * b - (ox * ox + oy * oy + oz * oz - 1);
  if (meets < 0) return false;
  for (const s of [-b - Math.sqrt(meets), -b + Math.sqrt(meets)]) {
    // In front of the cross: nearer the eye (4 away) than the planet's middle.
    if (s < 4 && place([ox + dir[0] * s, oy + dir[1] * s, oz + dir[2] * s]) === index) return true;
  }
  return false;
}

/** How many points of the cross each piece hides, with each pushed aside as far as `pushes` says. */
function hiding(turn: Turn, spin: number, tilt: number, pushes: readonly number[]) {
  const pieces = CRACK_PLATES.map((plate, k) => traced(plate, turn, spin, tilt, pushes[k] ?? 0));
  const place = (at: Vec) => plateAt(at, turn, spin, tilt);
  const counts = pieces.map(() => 0);
  let hidden = 0;
  for (const [sx, sy] of CROSS_POINTS) {
    let covered = false;
    pieces.forEach((piece, index) => {
      if (!hides(piece, index, sx, sy, place)) return;
      covered = true;
      counts[index] = (counts[index] ?? 0) + 1;
    });
    if (covered) hidden += 1;
  }
  return { shown: 1 - hidden / CROSS_POINTS.length, counts };
}

/**
 * How much of the cross shows (0–1) with the shell broken open, the planet
 * turned `spin`, each piece pushed aside as far as `pushes` says: of points
 * across its shape, the share no piece lies in front of — each piece traced
 * as the shader traces it, its outer face and its underside.
 */
export function crossShown(
  turn: Turn,
  spin: number,
  tilt: number,
  pushes: readonly number[],
): number {
  return hiding(turn, spin, tilt, pushes).shown;
}

/**
 * How far each piece is pushed aside (`pieceTransform`'s `push`, by its place
 * in `crack-plates.json`) so that at least `CROSS_SHOWN` of the cross shows,
 * whichever way the planet was turned when it broke (`spin`): the pieces in
 * its way pushed a little further at a time, the rest left be. Worked out
 * once, as the shell breaks.
 */
export function crossPushes(turn: Turn, spin: number, tilt: number): number[] {
  const pushes = CRACK_PLATES.map(() => 0);
  for (let round = 0; round < PUSH_ROUNDS; round += 1) {
    const { shown, counts } = hiding(turn, spin, tilt, pushes);
    if (shown >= CROSS_SHOWN) break;
    counts.forEach((count, k) => {
      if (count > 0) pushes[k] = Math.min(PUSH_MOST, (pushes[k] ?? 0) + PUSH_STEP);
    });
  }
  return pushes;
}
