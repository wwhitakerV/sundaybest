/**
 * RISE's coached practice round: three pairs, its own game. The first is
 * coached to a right pick — it freezes and waits for the wrong one to be
 * marked (a tap, or the right one marked, is told why it won't do), plays on
 * to the line, and freezes on the save with the time kept. The second is
 * coached to a wrong pick, on purpose — it freezes and waits for the right
 * answer to be marked, plays on, and freezes on the splat: its paint stays,
 * and the more that's wrong, the harder the questions are to see. The third
 * goes unaided. Then: you're ready.
 *
 * | step      | board                       | moves on when                       |
 * | --------- | --------------------------- | ----------------------------------- |
 * | `rising`  | runs to `paintAt`           | it's held → `paint`                 |
 * | `paint`   | frozen                      | the wrong one's marked → `go`       |
 * | `go`      | runs to past the line       | it's held → `saved`                 |
 * | `saved`   | frozen                      | continue → `next`                   |
 * | `next`    | runs to the second's freeze | it's held → `pick`                  |
 * | `pick`    | frozen                      | the right one's marked → `through`  |
 * | `through` | runs till the splat's down  | it's held → `splat`                 |
 * | `splat`   | frozen                      | continue → `alone`                  |
 * | `alone`   | runs, unaided               | the game's over → `ready`           |
 */
export type CoachStep =
  "rising" | "paint" | "go" | "saved" | "next" | "pick" | "through" | "splat" | "alone" | "ready";
export type CoachOutcome = "right" | "wrong" | "missed";

export type CoachState = {
  step: CoachStep;
  /** Why the move didn't do: a tap, the right one marked (first pair), or the wrong one (second). */
  nudge: "tap" | "right" | "wrong" | null;
  /** What the first pair kept, once saved. */
  spareMs: number | null;
  /** How the last, unaided pair went. */
  alone: CoachOutcome | null;
};

export type CoachEvent =
  /** The board reached the hold it was given (`coachBoard`), with what the first pair's kept so far. */
  | { type: "held"; spareMs: number }
  /** A stroke too short to mark: a tap. */
  | { type: "short" }
  /** A coached pair's mark, on its right answer or its wrong one. */
  | { type: "marked"; pair: number; side: "right" | "wrong" }
  /** Off a freeze with a button: the save, or the splat. */
  | { type: "continue" }
  /** The practice game's over: how the last pair went. */
  | { type: "over"; outcome: CoachOutcome };

/**
 * How long past the line the save is held, and the splat — long enough for
 * its paint to land (ms of the rise). The freeze for a move is `coachPaintAt`.
 */
export const COACH = { savedHoldMs: 450, splatHoldMs: 1300 };

export const COACH_START: CoachState = { step: "rising", nudge: null, spareMs: null, alone: null };

/** The first pair's mark: the wrong one plays on; the right one freezes, told to mark the other. */
function firstMarked(state: CoachState, side: "right" | "wrong"): CoachState {
  if (side === "wrong") return state.step === "go" ? state : { ...state, step: "go", nudge: null };
  return state.step === "paint" && state.nudge === "right"
    ? state
    : { ...state, step: "paint", nudge: "right" };
}

/** The second pair's mark: the right answer plays on, to the splat; the wrong one freezes, told why. */
function secondMarked(state: CoachState, side: "right" | "wrong"): CoachState {
  if (side === "right") {
    return state.step === "through" ? state : { ...state, step: "through", nudge: null };
  }
  return state.step === "pick" && state.nudge === "wrong"
    ? state
    : { ...state, step: "pick", nudge: "wrong" };
}

/** One step of the coach. Anything that doesn't belong to the step it's on changes nothing. */
export function coachReducer(state: CoachState, event: CoachEvent): CoachState {
  const { step } = state;
  switch (event.type) {
    case "held":
      if (step === "rising") return { ...state, step: "paint" };
      if (step === "go") return { ...state, step: "saved", spareMs: event.spareMs };
      if (step === "next") return { ...state, step: "pick" };
      if (step === "through") return { ...state, step: "splat" };
      return state;
    case "short":
      return (step === "paint" || step === "pick") && state.nudge !== "tap"
        ? { ...state, nudge: "tap" }
        : state;
    case "marked":
      if (event.pair === 0 && (step === "rising" || step === "paint" || step === "go")) {
        return firstMarked(state, event.side);
      }
      if (event.pair === 1 && (step === "next" || step === "pick" || step === "through")) {
        return secondMarked(state, event.side);
      }
      return state;
    case "continue":
      if (step === "saved") return { ...state, step: "next" };
      if (step === "splat") return { ...state, step: "alone" };
      return state;
    case "over":
      return step === "alone" ? { ...state, step: "ready", alone: event.outcome } : state;
  }
}

/**
 * How the board runs on a step: `frozen` (no time passes, though paint still
 * lands), and the game time it may run to before it's held (-1 for none).
 * `riseMs` is each pair's rise — the practice's pace is even, so the second
 * starts a rise after the first — and `paintAt`, how far into a pair's rise
 * it stops for the move (`coachPaintAt`).
 */
export function coachBoard(
  step: CoachStep,
  { riseMs, paintAt }: { riseMs: number; paintAt: number },
): { frozen: boolean; holdAt: number } {
  switch (step) {
    case "rising":
      return { frozen: false, holdAt: paintAt };
    case "go":
      return { frozen: false, holdAt: riseMs + COACH.savedHoldMs };
    case "next":
      return { frozen: false, holdAt: riseMs + paintAt };
    case "through":
      return { frozen: false, holdAt: riseMs * 2 + COACH.splatHoldMs };
    case "paint":
    case "saved":
    case "pick":
    case "splat":
      return { frozen: true, holdAt: -1 };
    case "alone":
    case "ready":
      return { frozen: false, holdAt: -1 };
  }
}

/** How a pair went from its mark: the wrong one marked, the right one, or neither. */
export function practiceOutcome(marked: number | undefined, right: 0 | 1): CoachOutcome {
  if (marked === undefined || marked < 0) return "missed";
  return marked === right ? "wrong" : "right";
}
