import { RISE_DEMO } from "./rise-demo";
import { beginStroke, endStroke, moveStroke } from "./rise-paint";
import { cornersBetween, onBalloon, penOn, timeMark, type TimedStroke } from "./rise-pen";
import type { RiseGame } from "./rise-rules";
import { newRiseGame, riseStage, type RisePairSpec } from "./rise-setup";
import { advanceRise, startRise } from "./rise-step";
import { RISE_TUTORIAL_MARKS, RISE_TUTORIAL_PAIR, TUTORIAL_WRONG_SIDE } from "./rise-tutorial";

type Point = { x: number; y: number };

/** The step the run is played in: a frame. */
const STEP_MS = 16;
/** The run: one missed (both burst black), one saved, then the walkthrough's pair — the key art's. */
const RUN: RisePairSpec[] = [RISE_DEMO[0]!, RISE_DEMO[3]!, RISE_TUTORIAL_PAIR];
const KEY = RUN.length - 1;
/** When the saved pair was marked, into its rise: it keeps 2.9s. */
const SAVED_MARK_MS = 2100;
/** The paint going on, into the key pair's rise, and how long the stroke takes. */
const PAINT_FROM = 1600;
const PAINT_MS = 640;
/** The moment: half a second before the key pair reaches the line. */
const BEFORE_LINE_MS = 500;
/** How many points the fingertip's path is traced in. */
const PATH_POINTS = 36;
/** The mark: a scribble over the whole balloon, so it reads as painted over. */
const SCRIBBLE: TimedStroke = timeMark([RISE_TUTORIAL_MARKS[1]!], 0).strokes[0]!;

/** Paint thrown onto the glass, [x, y, radius, balloon] each, less what balloon `index` threw. */
function withoutGlassFrom(glass: number[], index: number): number[] {
  const kept: number[] = [];
  for (let i = 0; i + 3 < glass.length; i += 4) {
    if (glass[i + 3] !== index) kept.push(glass[i]!, glass[i + 1]!, glass[i + 2]!, glass[i + 3]!);
  }
  return kept;
}

/** On to `until` ms of the game's clock, a frame at a time. */
function playTo(game: RiseGame, until: number): void {
  while (game.time + STEP_MS <= until) advanceRise(game, STEP_MS);
  if (game.time < until) advanceRise(game, until - game.time);
}

/** The run played to the moment, the scribble painted on as the pair rose. */
function playRun(width: number, height: number, skyRoom: number): RiseGame {
  const game = newRiseGame(riseStage(width, height, skyRoom), RUN);
  const saved = game.pairs[1]!;
  saved.marked = saved.right === 0 ? 1 : 0;
  saved.markedAt = SAVED_MARK_MS;
  startRise(game);
  const key = game.pairs[KEY]!;
  const wrong = KEY * 2 + TUTORIAL_WRONG_SIDE;
  playTo(game, key.start + PAINT_FROM);
  const first = onBalloon(game, wrong, penOn(SCRIBBLE, 0));
  beginStroke(game, first.x, first.y);
  let drawn = 0;
  for (let t = STEP_MS; t <= PAINT_MS; t += STEP_MS) {
    const share = t / PAINT_MS;
    for (const corner of cornersBetween(SCRIBBLE, drawn, share)) {
      const at = { x: SCRIBBLE.points[corner * 2]!, y: SCRIBBLE.points[corner * 2 + 1]! };
      const point = onBalloon(game, wrong, at);
      moveStroke(game, point.x, point.y);
    }
    const point = onBalloon(game, wrong, penOn(SCRIBBLE, share));
    moveStroke(game, point.x, point.y);
    drawn = share;
    advanceRise(game, STEP_MS);
  }
  endStroke(game);
  playTo(game, key.start + key.riseMs - BEFORE_LINE_MS);
  return game;
}

/**
 * Home's key art for RISE, from the game itself: a run under way — a missed
 * pair's black mess on the board and torn on the line, a saved one adrift in
 * the sky — and its third pair, asked, half a second from the line, the wrong
 * answer scribbled over, a fingertip where the stroke ended. With its `bare`
 * twin, the same moment with the paint not yet on (the run is deterministic,
 * so played again it's the same board), and the stroke traced point by point,
 * for the card's paint going on. `skyRoom` is extra sky over the board, for
 * room at the picture's top. Played once, on the JS thread.
 */
export function riseKeyArt(
  width: number,
  height: number,
  skyRoom = 0,
): {
  game: RiseGame;
  bare: RiseGame;
  pair: number;
  question: string;
  finger: Point;
  stroke: { from: Point; to: Point };
  path: Point[];
} {
  const game = playRun(width, height, skyRoom);
  const bare = playRun(width, height, skyRoom);
  const wrong = KEY * 2 + TUTORIAL_WRONG_SIDE;
  const plain = bare.balloons[wrong]!;
  plain.paint = [];
  plain.flecks = [];
  plain.tentative = -1;
  plain.tentativeFlecks = -1;
  bare.glass = withoutGlassFrom(bare.glass, wrong);
  bare.pairs[KEY]!.marked = -1;
  const path: Point[] = [];
  for (let i = 0; i <= PATH_POINTS; i += 1) {
    path.push(onBalloon(game, wrong, penOn(SCRIBBLE, i / PATH_POINTS)));
  }
  const from = path[0]!;
  const to = path.at(-1)!;
  return {
    game,
    bare,
    pair: KEY,
    question: RISE_TUTORIAL_PAIR.question,
    finger: to,
    stroke: { from, to },
    path,
  };
}
