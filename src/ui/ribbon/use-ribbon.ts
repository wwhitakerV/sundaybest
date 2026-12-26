import { useEffect, useRef } from "react";
import {
  Easing,
  runOnJS,
  useAnimatedReaction,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";

import { RIBBON_WINDOW, ribbonSlots } from "./ribbon";

export type RibbonOptions = {
  start: boolean;
  /** All simply there: nothing writes itself out. */
  instant: boolean;
  /** Once the last letter has started. */
  onDone: () => void;
  /** As the ribbon crosses into a letter (never a space), at most once a frame: for its tick. */
  onLetter?: () => void;
  /** How long each letter's slot lasts. */
  letterMs: number;
  /** The breath between paragraphs. */
  pauseMs: number;
};

/**
 * The paragraphs writing themselves out as a ribbon once `start`: a slot every
 * `letterMs`, each letter landing over the next few (`ribbonLanding`). One
 * clock — `progress`, on the UI thread — drives every letter and its tick
 * (`onLetter`): as it crosses into a letter (not a space) that letter ticks,
 * so the ticks never drift from what's seen. `onDone` once the last letter
 * has started; `starts` is each paragraph's first slot. `instant`: all simply
 * there.
 */
export function useRibbon(
  paragraphs: readonly string[],
  { start, instant, onDone, onLetter, letterMs, pauseMs }: RibbonOptions,
) {
  const pauseSlots = Math.round(pauseMs / letterMs);
  const slots = ribbonSlots(paragraphs, pauseSlots);
  const progress = useSharedValue(instant ? slots.total + RIBBON_WINDOW : 0);
  // The latest of each, for the clock's callback — without restarting the ribbon.
  const latest = useRef({ slots, onDone, onLetter, finished: false });
  useEffect(() => {
    latest.current.slots = slots;
    latest.current.onDone = onDone;
    latest.current.onLetter = onLetter;
  });

  useEffect(() => {
    if (!start || instant) return;
    const end = ribbonSlots(paragraphs, pauseSlots).total + RIBBON_WINDOW;
    progress.set(withTiming(end, { duration: end * letterMs, easing: Easing.linear }));
  }, [paragraphs, start, instant, progress, pauseSlots, letterMs]);

  // Slots the clock passed over since the last frame: one tick if any of them
  // is a letter, and done once it's past the last.
  const crossed = (from: number, to: number) => {
    const { slots: current, onDone: done, onLetter: tick, finished } = latest.current;
    for (let slot = from; slot < to; slot += 1) {
      if (current.letterAt.at(slot)?.trim()) {
        tick?.();
        break;
      }
    }
    if (!finished && to >= current.total) {
      latest.current.finished = true;
      done();
    }
  };

  useAnimatedReaction(
    () => Math.floor(progress.get()),
    (slot, previous) => {
      if (previous === null || slot <= previous) return;
      runOnJS(crossed)(previous, slot);
    },
  );

  return { progress, starts: slots.starts };
}
