import { runOnJS, useAnimatedReaction, type SharedValue } from "react-native-reanimated";

import {
  burstFeedback,
  paintFeedback,
  popFeedback,
  selectionFeedback,
  successFeedback,
  surgeFeedback,
} from "@/core/haptics/haptics";
import { activePair, surgeStep, type RiseGame } from "@/entities/rise";

/** A surge tap's place, as one number: its pair, then its tap (a pair has fewer than this). */
const SURGE_KEY = 1000;

/** A finished board's marks: what's kept of the run. */
export type BoardMarks = { marked: number; markedAt: number }[];

/**
 * What the board tells the screen as it plays, from the UI thread: each
 * haptic as it happens — the brush landing, a mark made or moved, a clean
 * pop, a black burst, a balloon saved, and the surge building to the line —
 * which pair is rising now, and, once it's over, its marks.
 */
export function useRiseReactions(
  game: SharedValue<RiseGame>,
  onPair: (index: number) => void,
  onOver: (marks: BoardMarks) => void,
  onError: (where: string, message: string) => void,
) {
  useAnimatedReaction(
    () => {
      const { events } = game.get();
      return [events.touches, events.marks, events.pops, events.bursts, events.saves];
    },
    (next, previous) => {
      if (previous === null) return;
      try {
        if (next[0]! > previous[0]!) runOnJS(paintFeedback)();
        if (next[1]! > previous[1]!) runOnJS(selectionFeedback)();
        if (next[2]! > previous[2]!) runOnJS(popFeedback)();
        if (next[3]! > previous[3]!) runOnJS(burstFeedback)();
        if (next[4]! > previous[4]!) runOnJS(successFeedback)();
      } catch (error) {
        runOnJS(onError)("haptics", String(error));
      }
    },
  );
  // The surge: each of its taps as the clock passes it, stopping dead at the line.
  useAnimatedReaction(
    () => {
      try {
        const step = surgeStep(game.get());
        return step ? step.pair * SURGE_KEY + step.tick : -1;
      } catch {
        return -1;
      }
    },
    (next, previous) => {
      if (next < 0 || next === previous) return;
      try {
        const step = surgeStep(game.get());
        if (step) runOnJS(surgeFeedback)(step.level);
      } catch (error) {
        runOnJS(onError)("surge", String(error));
      }
    },
  );
  useAnimatedReaction(
    () => {
      try {
        return activePair(game.get());
      } catch {
        return -1;
      }
    },
    (next, previous) => {
      if (next !== previous) runOnJS(onPair)(next);
    },
  );
  useAnimatedReaction(
    () => game.get().phase,
    (next, previous) => {
      if (previous !== "play" || next !== "over") return;
      try {
        const marks: BoardMarks = game
          .get()
          .pairs.map((pair) => ({ marked: pair.marked, markedAt: pair.markedAt }));
        runOnJS(onOver)(marks);
      } catch (error) {
        runOnJS(onError)("over", String(error));
      }
    },
  );
}
