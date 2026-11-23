import { useEffect, useMemo, useState } from "react";
import {
  runOnJS,
  useAnimatedReaction,
  useFrameCallback,
  useSharedValue,
} from "react-native-reanimated";

import { RISE_DEMO, RISE_DEMO_MARKS, RISE_DEMO_STROKES } from "../logic/rise-demo";
import { beginStroke, endStroke, moveStroke } from "../logic/rise-paint";
import { cornersBetween, onBalloon, penOn, timeMark } from "../logic/rise-pen";
import { RISE, type RiseGame } from "../logic/rise-rules";
import { newRiseGame, riseStage } from "../logic/rise-setup";
import { activePair, advanceRise, replayRise, startRise } from "../logic/rise-step";

/** When, into each pair's rise, the preview starts its mark (ms): well up the board, in plain view. */
const MARK_FROM = 3200;

/** Each demo pair's mark, timed: from well up the board, in plain view. */
const MARKS = RISE_DEMO_STROKES.map((strokes) => timeMark(strokes, MARK_FROM));
/** A rest on the finished board before it starts again. */
const REST_MS = 2500;

/** The demo, started. */
function freshDemo(width: number, height: number): RiseGame {
  "worklet";
  const game = newRiseGame(riseStage(width, height), RISE_DEMO);
  startRise(game);
  return game;
}

/** The demo as it ends, for the still board: what it would leave behind. */
function finishedDemo(width: number, height: number): RiseGame {
  "worklet";
  const marks = RISE_DEMO_MARKS.map((marked, index) => ({
    marked,
    markedAt: MARKS[index]?.end ?? MARK_FROM,
  }));
  return replayRise(newRiseGame(riseStage(width, height), RISE_DEMO), marks);
}

/**
 * Home's preview of RISE: the real game playing the demo pairs, a pen
 * crossing one of each pair out, a different mark on each
 * (`RISE_DEMO_STROKES`) — the right one half the time, a burst, so it shows
 * what's at stake — then resting on what it left, and starting again. While
 * `running`; else the finished board, still (Reduce Motion, or off screen).
 * With it, the question of the pair rising now, as the game shows it — none
 * between pairs, or while it's still.
 */
export function useRiseAutoplay(width: number, height: number, running: boolean) {
  const still = useMemo(() => finishedDemo(width, height), [width, height]);
  const game = useSharedValue(still);
  const pen = useSharedValue(-1);
  // How far along the stroke it's drawn: the pen passes through every corner since.
  const drawn = useSharedValue(0);
  const loop = useFrameCallback((frame) => {
    const value = game.get();
    const last = value.pairs.at(-1);
    const end = (last ? last.start + last.riseMs : 0) + RISE.endMs + REST_MS;
    if (value.time > end) {
      game.set(freshDemo(width, height));
      pen.set(-1);
      return;
    }
    game.modify((current) => {
      "worklet";
      const index = activePair(current);
      const at = index >= 0 ? current.time - current.pairs[index]!.start : -1;
      const target = index * 2 + (RISE_DEMO_MARKS.at(index) ?? 0);
      const strokes = index >= 0 ? (MARKS[index]?.strokes ?? []) : [];
      const drawing = strokes.findIndex((stroke) => at >= stroke.start && at < stroke.end);
      const stroke = strokes[drawing];
      if (stroke) {
        // Each stroke its own: the pen lifted between them, as a hand draws an X.
        const key = index * 100 + drawing;
        // A flick: quickening into the stroke, easing off at its end.
        const t = (at - stroke.start) / (stroke.end - stroke.start);
        const share = t < 0.5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2;
        if (pen.get() !== key) {
          if (pen.get() >= 0) endStroke(current);
          const first = onBalloon(current, target, penOn(stroke, 0));
          beginStroke(current, first.x, first.y);
          pen.set(key);
          drawn.set(0);
        }
        // Every corner it passed this frame, then where it is: a zigzag keeps its corners at speed.
        for (const corner of cornersBetween(stroke, drawn.get(), share)) {
          const at = { x: stroke.points[corner * 2]!, y: stroke.points[corner * 2 + 1]! };
          const point = onBalloon(current, target, at);
          moveStroke(current, point.x, point.y);
        }
        const point = onBalloon(current, target, penOn(stroke, share));
        moveStroke(current, point.x, point.y);
        drawn.set(share);
      } else if (pen.get() >= 0) {
        endStroke(current);
        pen.set(-1);
      }
      advanceRise(current, frame.timeSincePreviousFrame ?? 0);
      return current;
    });
  }, false);

  useEffect(() => {
    loop.setActive(running);
    game.set(running ? freshDemo(width, height) : still);
    pen.set(-1);
  }, [running, loop, game, pen, still, width, height]);

  // The pair rising now: told to React only as it changes, never each frame.
  const [asked, setAsked] = useState(-1);
  useAnimatedReaction(
    () => (running ? activePair(game.get()) : -1),
    (now, before) => {
      if (now !== before) runOnJS(setAsked)(now);
    },
    [running],
  );

  return { game, question: asked >= 0 ? (RISE_DEMO[asked]?.question ?? null) : null };
}
