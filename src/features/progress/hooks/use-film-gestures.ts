import { useWindowDimensions } from "react-native";
import { Gesture } from "react-native-gesture-handler";
import { runOnJS, type SharedValue } from "react-native-reanimated";

import { space } from "@/theme";
import { sheetRelease } from "@/utils/motion/sheetRelease";
import { filmStep } from "../logic/film-steps";

/** A touch held this long holds the film; let go sooner, it's a tap. */
const HOLD_MS = 250;

/** The share of the screen's width, from the left, that a tap goes back from. */
const BACK_SHARE = 1 / 3;

/**
 * The film's touches, as a story's: a tap on the right goes on a scene, one
 * on the left third back (`filmStep`), never along the top (`top`), where
 * the bars and the close are; a touch held keeps the scene on screen until
 * it's let go, its writing finishing but nothing moving on (`paused`); pulled down, it closes (`leave`), held while it's pulled.
 */
export function useFilmGestures(input: {
  time: SharedValue<number>;
  paused: SharedValue<boolean>;
  stopped: SharedValue<boolean>;
  steps: { starts: readonly number[]; written: readonly number[]; tappable: readonly boolean[] };
  top: number;
  leave: () => void;
}) {
  const { time, paused, stopped, steps, top, leave } = input;
  const { width, height } = useWindowDimensions();
  const tap = Gesture.Tap()
    .withTestId("film-tap")
    .maxDuration(HOLD_MS)
    .onEnd((event) => {
      if (stopped.get() || event.y < top) return;
      const toward = event.x < width * BACK_SHARE ? "back" : "forward";
      const next = filmStep(time.get(), toward, steps);
      if (next !== null) time.set(next);
    });
  const hold = Gesture.LongPress()
    .withTestId("film-hold")
    .minDuration(HOLD_MS)
    .maxDistance(space[8])
    .onStart(() => {
      paused.set(true);
    })
    .onFinalize(() => {
      paused.set(false);
    });
  const pull = Gesture.Pan()
    .withTestId("film-pull")
    .activeOffsetY([-space[8], space[8]])
    .onStart(() => {
      paused.set(true);
    })
    .onFinalize(() => {
      paused.set(false);
    })
    .onEnd((event) => {
      if (sheetRelease(event.translationY, event.velocityY, height).closes) runOnJS(leave)();
    });
  return Gesture.Simultaneous(pull, Gesture.Exclusive(hold, tap));
}
