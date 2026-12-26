import { useCallback } from "react";
import {
  runOnJS,
  useAnimatedReaction,
  useFrameCallback,
  useSharedValue,
  type FrameInfo,
  type SharedValue,
} from "react-native-reanimated";

import { heldAt, nextFilmTime, sceneAt } from "../logic/film-timeline";

/**
 * The film's one clock, on the UI thread: `time`, in ms (kept by Progress,
 * which reads it for its planet), running while not `stopped` (closing), waiting at `waitAt` — the question
 * at the end — until it's `answered`, and stopping at `endAt`, the end card. Each scene's arrival is told to JS (`onScene`) as the clock crosses
 * into it. Every motion in the film reads `time`. Held (`paused`, a finger
 * on the screen), it writes the scene on screen to its end and goes no
 * further, so nothing moves on until it's let go.
 */
export function useFilmClock(input: {
  time: SharedValue<number>;
  starts: readonly number[];
  /** When each scene's all written, from its start: held, the film writes on to there. */
  written: readonly number[];
  endAt: number;
  waitAt: number | null;
  onScene: (scene: number) => void;
}) {
  const { time, starts, written, endAt, waitAt, onScene } = input;
  const paused = useSharedValue(false);
  const answered = useSharedValue(false);
  // Closing: it stops for good where it is.
  const stopped = useSharedValue(false);

  // Kept the same from render to render: a new one would be registered afresh, losing a frame.
  const tick = useCallback(
    (frame: FrameInfo) => {
      "worklet";
      if (stopped.get()) return;
      const delta = frame.timeSincePreviousFrame ?? 0;
      const now = time.get();
      // Held, it writes the scene on screen to its end, and goes no further.
      const held = paused.get() ? heldAt(now, starts, written) : null;
      time.set(nextFilmTime(now, delta, { endAt, waitAt, answered: answered.get(), heldAt: held }));
    },
    [endAt, waitAt, answered, paused, stopped, time, starts, written],
  );
  useFrameCallback(tick);

  useAnimatedReaction(
    () => sceneAt(time.get(), starts),
    (scene, before) => {
      if (before !== null && scene !== before) runOnJS(onScene)(scene);
    },
    [starts, onScene],
  );

  return { time, paused, answered, stopped };
}
