import type { RiseGame } from "./rise-rules";
import { bodyStretch } from "./rise-shape";

/**
 * A scripted pen on RISE's board — Home's preview and its walkthrough: a
 * mark's strokes timed as a quick finger draws them, where along a stroke the
 * pen is, the corners it passes, and a point in a balloon's shares placed on
 * the screen where the balloon is. Worklets, each after what it calls.
 */

/**
 * How the pen moves — fast, as a finger makes a quick mark: ms for each share
 * of the balloon its stroke travels, the quick lift between strokes, and the
 * longest a whole mark takes (a scribble over the whole balloon is frantic,
 * not slow).
 */
const PEN = { msPerShare: 120, liftMs: 70, mostMs: 1100 };

/** One stroke of a mark, timed: its points, how far along it each is, and when it's drawn (ms into the rise). */
export type TimedStroke = {
  points: readonly number[];
  along: number[];
  start: number;
  end: number;
};

/**
 * A mark's strokes, one after the other from `from` (ms), each as long as it
 * takes the pen to travel it — all quicker, if the mark would take longer
 * than `PEN.mostMs`.
 */
export function timeMark(
  strokes: readonly (readonly number[])[],
  from: number,
): {
  strokes: TimedStroke[];
  end: number;
} {
  const measured = strokes.map((points) => {
    const along = [0];
    for (let i = 2; i < points.length; i += 2) {
      const step = Math.hypot(points[i]! - points[i - 2]!, points[i + 1]! - points[i - 1]!);
      along.push(along.at(-1)! + step);
    }
    return { points, along };
  });
  const lifts = (strokes.length - 1) * PEN.liftMs;
  const drawing = measured.reduce((sum, { along }) => sum + along.at(-1)! * PEN.msPerShare, 0);
  const pace = PEN.msPerShare * Math.min(1, (PEN.mostMs - lifts) / drawing);
  let at = from;
  const timed = measured.map(({ points, along }) => {
    const start = at;
    const end = start + along.at(-1)! * pace;
    at = end + PEN.liftMs;
    return { points, along, start, end };
  });
  return { strokes: timed, end: timed.at(-1)?.end ?? from };
}

/** Where on a stroke the pen is, `share` of the way along it: in the balloon's shares. */
export function penOn(stroke: TimedStroke, share: number): { x: number; y: number } {
  "worklet";
  const { points, along } = stroke;
  const total = along.at(-1) ?? 0;
  const reach = Math.min(1, Math.max(0, share)) * total;
  let i = 1;
  while (i < along.length - 1 && along[i]! < reach) i += 1;
  const from = along[i - 1] ?? 0;
  const span = (along[i] ?? from) - from || 1;
  const t = Math.min(1, (reach - from) / span);
  return {
    x: points[(i - 1) * 2]! + (points[i * 2]! - points[(i - 1) * 2]!) * t,
    y: points[(i - 1) * 2 + 1]! + (points[i * 2 + 1]! - points[(i - 1) * 2 + 1]!) * t,
  };
}

/** The corners of a stroke the pen passed between `from` and `to` of the way along it: their points' indexes. */
export function cornersBetween(stroke: TimedStroke, from: number, to: number): number[] {
  "worklet";
  const total = stroke.along.at(-1) ?? 0;
  const out: number[] = [];
  for (let i = 1; i < stroke.along.length - 1; i += 1) {
    const at = stroke.along[i]! / (total || 1);
    if (at > from && at <= to) out.push(i);
  }
  return out;
}

/** A point in a balloon's shares, on the screen where the balloon is: turned and sized as it's drawn. */
export function onBalloon(game: RiseGame, index: number, at: { x: number; y: number }) {
  "worklet";
  const b = game.balloons[index]!;
  const stretch = bodyStretch(b);
  const lx = at.x * (game.stage.balloonW / 2) * stretch.x;
  const ly = at.y * (game.stage.balloonH / 2) * stretch.y;
  const cos = Math.cos(b.angle);
  const sin = Math.sin(b.angle);
  return { x: b.x + lx * cos - ly * sin, y: b.y + lx * sin + ly * cos };
}
