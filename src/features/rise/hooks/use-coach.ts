import { useEffect, useReducer, useState } from "react";
import {
  runOnJS,
  useAnimatedReaction,
  useSharedValue,
  type SharedValue,
} from "react-native-reanimated";

import { keptMs, RISE_PRACTICE, RISE_PRACTICE_PACE, type RiseGame } from "@/entities/rise";
import { coachPaintAt, coachPointer, type CoachPointer } from "../logic/coach-pointer";
import {
  COACH_START,
  coachBoard,
  coachCopy,
  coachReducer,
  type CoachOutcome,
} from "../logic/coach";

/** The first pair's rise in the practice round: when its line comes. */
const FIRST_RISE_MS = RISE_PRACTICE_PACE[0] ?? 5000;

/**
 * The coached practice round, over the board (`logic/coach.ts`): while it's
 * on, the board runs, holds, and freezes as the coach's step says
 * (`frozen`, `holdAt`, for `useRiseLoop`), and what the board does — held,
 * a tap, the first pair's mark — moves the coach on, from the UI thread.
 * It stops the first pair whole, under the question (`coachPaintAt`), and
 * frozen, reads where to point (`coachPointer`) once. Its last button
 * leads into today's six, or back to today's result if it's played.
 */
export function useCoach(
  game: SharedValue<RiseGame>,
  stage: RiseGame["stage"] | null,
  dayPlayed: boolean,
) {
  const [on, setOn] = useState(false);
  const [state, dispatch] = useReducer(coachReducer, COACH_START);
  const [pointer, setPointer] = useState<CoachPointer | null>(null);
  const paintAt = stage ? coachPaintAt(stage, FIRST_RISE_MS) : -1;
  const coaching = useSharedValue(false);
  const frozen = useSharedValue(false);
  const holdAt = useSharedValue(-1);

  // The coach's step, told to the board on the UI thread.
  useEffect(() => {
    const board =
      on && paintAt >= 0
        ? coachBoard(state.step, { riseMs: FIRST_RISE_MS, paintAt })
        : { frozen: false, holdAt: -1 };
    coaching.set(on);
    frozen.set(board.frozen);
    holdAt.set(board.holdAt);
  }, [on, state.step, paintAt, coaching, frozen, holdAt]);

  function onHeld(spareMs: number) {
    dispatch({ type: "held", spareMs });
  }
  function onMarked(right: boolean) {
    dispatch({ type: "marked", side: right ? "right" : "wrong" });
  }
  function onShort() {
    dispatch({ type: "short" });
  }

  // Held: the board reached its hold — with what the first pair's kept, if it's been saved.
  useAnimatedReaction(
    () => coaching.get() && holdAt.get() >= 0 && game.get().time >= holdAt.get(),
    (held, previous) => {
      if (!held || previous === true) return;
      const first = game.get().pairs[0];
      const saved = first !== undefined && first.marked >= 0 && first.marked !== first.right;
      runOnJS(onHeld)(saved ? keptMs(first.markedAt, first.riseMs) : 0);
    },
  );
  // The first pair's mark, made or moved.
  useAnimatedReaction(
    () => (coaching.get() ? (game.get().pairs[0]?.marked ?? -1) : -1),
    (marked, previous) => {
      if (marked < 0 || marked === previous) return;
      runOnJS(onMarked)(marked === game.get().pairs[0]?.right);
    },
  );
  // A stroke too short to mark: a tap.
  useAnimatedReaction(
    () => (coaching.get() ? game.get().events.shortStrokes : 0),
    (count, previous) => {
      if (previous !== null && count > previous) runOnJS(onShort)();
    },
  );
  // Frozen: where to point, read once from the still board.
  useAnimatedReaction(
    () => coaching.get() && frozen.get(),
    (still, previous) => {
      if (still && previous !== true) runOnJS(setPointer)(coachPointer(game.get(), 0));
    },
  );

  return {
    active: on,
    /** For the board's loop: frozen, and the time it may run to. */
    frozen,
    holdAt,
    step: state.step,
    copy: coachCopy(state, RISE_PRACTICE, dayPlayed),
    pointer: state.step === "paint" ? pointer : null,
    begin: () => setOn(true),
    end: () => setOn(false),
    onContinue: () => dispatch({ type: "continue" }),
    over: (outcome: CoachOutcome) => dispatch({ type: "over", outcome }),
  };
}
