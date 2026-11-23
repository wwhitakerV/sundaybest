import { useEffect, useReducer, useState } from "react";
import {
  runOnJS,
  useAnimatedReaction,
  useSharedValue,
  type SharedValue,
} from "react-native-reanimated";

import { keptMs, RISE_PRACTICE, RISE_PRACTICE_PACE, type RiseGame } from "@/entities/rise";
import { coachPaintAt, coachPointer, type CoachPointer } from "../logic/coach-pointer";
import { COACH_START, coachBoard, coachReducer, type CoachOutcome } from "../logic/coach";
import { coachCopy } from "../logic/coach-copy";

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
  onError: (where: string, message: string) => void,
) {
  const [on, setOn] = useState(false);
  const [state, dispatch] = useReducer(coachReducer, COACH_START);
  const [pointer, setPointer] = useState<CoachPointer | null>(null);
  const paintAt = stage ? coachPaintAt(stage, FIRST_RISE_MS) : -1;
  const coaching = useSharedValue(false);
  const frozen = useSharedValue(false);
  const holdAt = useSharedValue(-1);
  // The pair the coach points at while frozen for a move: the first (its wrong answer), the second
  // (its right one, for a wrong pick on purpose) — or none.
  const pointPair = useSharedValue(-1);

  // The coach's step, told to the board on the UI thread.
  useEffect(() => {
    const board =
      on && paintAt >= 0
        ? coachBoard(state.step, { riseMs: FIRST_RISE_MS, paintAt })
        : { frozen: false, holdAt: -1 };
    coaching.set(on);
    pointPair.set(state.step === "paint" ? 0 : state.step === "pick" ? 1 : -1);
    frozen.set(board.frozen);
    holdAt.set(board.holdAt);
  }, [on, state.step, paintAt, coaching, frozen, holdAt, pointPair]);

  function onHeld(spareMs: number) {
    dispatch({ type: "held", spareMs });
  }
  function onMarked(pair: number, right: boolean) {
    dispatch({ type: "marked", pair, side: right ? "right" : "wrong" });
  }
  function onShort() {
    dispatch({ type: "short" });
  }

  // Held: the board reached its hold — with what the first pair's kept, if it's been saved.
  // Each of these catches its own error and says it: thrown on the UI thread, it would abort the app.
  useAnimatedReaction(
    () => coaching.get() && holdAt.get() >= 0 && game.get().time >= holdAt.get(),
    (held, previous) => {
      if (!held || previous === true) return;
      try {
        const first = game.get().pairs[0];
        const saved = first !== undefined && first.marked >= 0 && first.marked !== first.right;
        runOnJS(onHeld)(saved ? keptMs(first.markedAt, first.riseMs) : 0);
      } catch (error) {
        runOnJS(onError)("coach held", String(error));
      }
    },
  );
  // The first pair's mark, made or moved.
  useAnimatedReaction(
    () => (coaching.get() ? (game.get().pairs[0]?.marked ?? -1) : -1),
    (marked, previous) => {
      if (marked < 0 || marked === previous) return;
      try {
        runOnJS(onMarked)(0, marked === game.get().pairs[0]?.right);
      } catch (error) {
        runOnJS(onError)("coach mark", String(error));
      }
    },
  );
  // The second pair's mark, made or moved: the wrong pick on purpose.
  useAnimatedReaction(
    () => (coaching.get() ? (game.get().pairs[1]?.marked ?? -1) : -1),
    (marked, previous) => {
      if (marked < 0 || marked === previous) return;
      try {
        runOnJS(onMarked)(1, marked === game.get().pairs[1]?.right);
      } catch (error) {
        runOnJS(onError)("coach mark", String(error));
      }
    },
  );
  // A stroke too short to mark: a tap.
  useAnimatedReaction(
    () => (coaching.get() ? game.get().events.shortStrokes : 0),
    (count, previous) => {
      if (previous !== null && count > previous) runOnJS(onShort)();
    },
  );
  // Frozen for a move: where to point, read once from the still board.
  useAnimatedReaction(
    () => (coaching.get() && frozen.get() ? pointPair.get() : -1),
    (pair, previous) => {
      if (pair < 0 || pair === previous) return;
      try {
        runOnJS(setPointer)(coachPointer(game.get(), pair, pair === 1 ? "right" : "wrong"));
      } catch (error) {
        runOnJS(onError)("coach pointer", String(error));
      }
    },
  );

  return {
    active: on,
    /** For the board's loop: frozen, and the time it may run to. */
    frozen,
    holdAt,
    step: state.step,
    copy: coachCopy(state, RISE_PRACTICE, dayPlayed),
    pointer: state.step === "paint" || state.step === "pick" ? pointer : null,
    begin: () => setOn(true),
    end: () => setOn(false),
    onContinue: () => dispatch({ type: "continue" }),
    over: (outcome: CoachOutcome) => dispatch({ type: "over", outcome }),
  };
}
