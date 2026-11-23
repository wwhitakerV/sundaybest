import { beginStroke, endStroke, moveStroke } from "./rise-paint";
import { cornersBetween, onBalloon, penOn, type TimedStroke } from "./rise-pen";
import type { RiseGame } from "./rise-rules";

type Point = { x: number; y: number };

/** The steps the pen's traced in: enough for a smooth stroke, and the finger's path. */
const STEPS = 48;

/**
 * What a real mark on balloon `index` would look like, the board frozen as
 * it is: `stroke` painted by the game's own brush on a copy of the game —
 * its paint, in the balloon's points (`Balloon.paint`'s form); how much of
 * it is down at each step of the pen (`dabs`, points of four numbers); and
 * the pen's path on screen. The game itself is untouched, and nothing's
 * marked: a coach shows it as a ghost (`Balloon.ghost`). Worklet: made on
 * the UI thread, at a freeze.
 */
export function ghostStroke(
  game: RiseGame,
  index: number,
  stroke: TimedStroke,
): { paint: number[]; dabs: number[]; path: Point[] } {
  "worklet";
  // A copy of plain data: the board's own, never shown, never kept.
  const twin = JSON.parse(JSON.stringify(game)) as RiseGame;
  const balloon = twin.balloons[index]!;
  const from = balloon.paint.length;
  const first = onBalloon(twin, index, penOn(stroke, 0));
  beginStroke(twin, first.x, first.y);
  const path: Point[] = [first];
  const dabs: number[] = [(balloon.paint.length - from) / 4];
  let drawn = 0;
  for (let step = 1; step <= STEPS; step += 1) {
    const share = step / STEPS;
    for (const corner of cornersBetween(stroke, drawn, share)) {
      const at = { x: stroke.points[corner * 2]!, y: stroke.points[corner * 2 + 1]! };
      const point = onBalloon(twin, index, at);
      moveStroke(twin, point.x, point.y);
    }
    const point = onBalloon(twin, index, penOn(stroke, share));
    moveStroke(twin, point.x, point.y);
    path.push(point);
    dabs.push((balloon.paint.length - from) / 4);
    drawn = share;
  }
  endStroke(twin);
  return { paint: balloon.paint.slice(from), dabs, path };
}
