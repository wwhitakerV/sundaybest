import { Easing } from "react-native-reanimated";

import { motion } from "@/theme";
import { SPIN_MS } from "./tap-spin";

const { film } = motion;
const easeOut = Easing.out(Easing.cubic);
const easeInOut = Easing.inOut(Easing.cubic);

/** 0–1, how far `time` is through the stretch from `from` lasting `length`. Worklet. */
function through(time: number, from: number, length: number): number {
  "worklet";
  return Math.min(1, Math.max(0, (time - from) / length));
}

/**
 * How far the opening's colour has poured out of the planet over Progress
 * (0–1), `time` into the film: at once, covering the screen `flood.ms` on.
 * Worklet.
 */
export function floodClosed(time: number): number {
  "worklet";
  // Moving from its first frame, easing only as it reaches the corners.
  return easeOut(through(time, 0, film.flood.ms));
}

/**
 * The planet's size (1 its own), `sinceTap` from the tap and `leaving`
 * through the film's close (0–1): growing slowly from the tap, with the
 * spin, to `planetGrow` as the spin ends, then held — never swelling and
 * settling — and shrinking back to its own size as the film closes, so
 * nothing snaps when it's gone. Worklet.
 */
export function planetGrowth(sinceTap: number, leaving: number): number {
  "worklet";
  const grown = easeInOut(through(sinceTap, 0, SPIN_MS));
  const back = easeInOut(through(leaving, 0, 0.6));
  return 1 + (film.planetGrow - 1) * grown * (1 - back);
}

/** How far the plan's name has come in (0–1): once the flood has closed, by the entrance's end. Worklet. */
export function captionIn(time: number): number {
  "worklet";
  return easeOut(through(time, film.flood.ms, film.enterMs - film.flood.ms));
}

/**
 * How far each part of the film has gone as it closes, `leaving` through it
 * (0–1): the words and the close first, then the colour drawn back into the
 * planet as the planet comes back, then the flood pulling back out to the
 * screen's edges, off Progress. Worklet.
 */
export function leaveSteps(leaving: number): {
  words: number;
  colour: number;
  planet: number;
  flood: number;
} {
  "worklet";
  return {
    words: easeOut(through(leaving, 0, 0.3)),
    colour: easeInOut(through(leaving, 0.1, 0.5)),
    planet: easeOut(through(leaving, 0.2, 0.4)),
    flood: easeInOut(through(leaving, 0.6, 0.4)),
  };
}
