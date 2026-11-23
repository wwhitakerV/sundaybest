import { formatSpare, type RisePairSpec } from "@/entities/rise";

/**
 * RISE's coached practice round: two pairs, its own game. The first is
 * coached — it rises, then the board freezes on it and waits for the move:
 * the wrong one painted over (a tap, or the right one painted, is told
 * why it won't do); it plays on to the line, and freezes on the save with
 * the time kept. The second goes unaided. Then: you're ready.
 *
 * | step     | board                  | moves on when                     |
 * | -------- | ---------------------- | --------------------------------- |
 * | `rising` | runs to `paintAt`      | it's held → `paint`               |
 * | `paint`  | frozen                 | the wrong one's marked → `go`     |
 * | `go`     | runs to past the line  | it's held → `saved`               |
 * | `saved`  | frozen                 | continue → `alone`                |
 * | `alone`  | runs, unaided          | the game's over → `ready`         |
 */
export type CoachStep = "rising" | "paint" | "go" | "saved" | "alone" | "ready";
export type CoachOutcome = "right" | "wrong" | "missed";

export type CoachState = {
  step: CoachStep;
  /** Why the move didn't do: a tap, or the right one painted. */
  nudge: "tap" | "right" | null;
  /** What the first pair kept, once saved. */
  spareMs: number | null;
  /** How the second, unaided pair went. */
  alone: CoachOutcome | null;
};

export type CoachEvent =
  /** The board reached the hold it was given (`coachBoard`), with what the first pair's kept so far. */
  | { type: "held"; spareMs: number }
  /** A stroke too short to mark: a tap. */
  | { type: "short" }
  /** The first pair's mark, on the right answer or the wrong one. */
  | { type: "marked"; side: "right" | "wrong" }
  /** Off the save, to the pair played alone. */
  | { type: "continue" }
  /** The practice game's over: how the second pair went. */
  | { type: "over"; outcome: CoachOutcome };

/** How long past the line the save is held (ms of its rise). The freeze for the move is `coachPaintAt`. */
export const COACH = { savedHoldMs: 450 };

export const COACH_START: CoachState = { step: "rising", nudge: null, spareMs: null, alone: null };

/** One step of the coach. Anything that doesn't belong to the step it's on changes nothing. */
export function coachReducer(state: CoachState, event: CoachEvent): CoachState {
  const { step } = state;
  switch (event.type) {
    case "held":
      if (step === "rising") return { ...state, step: "paint" };
      if (step === "go") return { ...state, step: "saved", spareMs: event.spareMs };
      return state;
    case "short":
      return step === "paint" && state.nudge !== "tap" ? { ...state, nudge: "tap" } : state;
    case "marked":
      if (step !== "rising" && step !== "paint" && step !== "go") return state;
      if (event.side === "wrong") {
        return step === "go" ? state : { ...state, step: "go", nudge: null };
      }
      return step === "paint" && state.nudge === "right"
        ? state
        : { ...state, step: "paint", nudge: "right" };
    case "continue":
      return step === "saved" ? { ...state, step: "alone" } : state;
    case "over":
      return step === "alone" ? { ...state, step: "ready", alone: event.outcome } : state;
  }
}

/**
 * How the board runs on a step: `frozen` (no time passes, though paint still
 * lands), and the game time it may run to before it's held (-1 for none).
 * `riseMs` is the first pair's rise (it starts at 0); `paintAt`, when it
 * stops for the move (`coachPaintAt`).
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
    case "paint":
    case "saved":
      return { frozen: true, holdAt: -1 };
    case "alone":
    case "ready":
      return { frozen: false, holdAt: -1 };
  }
}

/** How a pair went from its mark: the wrong one painted, the right one, or neither. */
export function practiceOutcome(marked: number | undefined, right: 0 | 1): CoachOutcome {
  if (marked === undefined || marked < 0) return "missed";
  return marked === right ? "wrong" : "right";
}

/** What the coach says on a step: a big line, a smaller one, and its button, if it has one — or nothing. Its last button leads into today's six, or back to today's result once it's played. */
export function coachCopy(
  state: CoachState,
  pairs: readonly RisePairSpec[],
  dayPlayed = false,
): { title: string; detail: string; action: string | null } | null {
  const [first, second] = pairs;
  if (!first || !second) return null;
  const rightOne = first.answers[first.right];
  const wrongOne = first.answers[first.right === 0 ? 1 : 0];
  switch (state.step) {
    case "paint":
      if (state.nudge === "tap") {
        return {
          title: "Draw across it. A tap won't count.",
          detail: `Drag your finger over ${wrongOne}.`,
          action: null,
        };
      }
      if (state.nudge === "right") {
        return {
          title: `${rightOne} is the right one. Let it rise.`,
          detail: `Paint over ${wrongOne} instead.`,
          action: null,
        };
      }
      return {
        title: `${wrongOne} is the wrong one.`,
        detail: "Drag your finger across it, before the line.",
        action: null,
      };
    case "saved":
      return {
        title: `${rightOne} rose with ${formatSpare(state.spareMs ?? 0)} to spare.`,
        detail: "The quicker you paint, the more time you keep. Now one on your own.",
        action: "Try one on your own",
      };
    case "ready":
      return {
        title: "You're ready.",
        detail: readyDetail(state.alone, second),
        action: dayPlayed ? "See your result" : "Play today's six",
      };
    default:
      return null;
  }
}

/** Under "You're ready.": how the unaided pair went, and what to remember if it burst. */
function readyDetail(alone: CoachOutcome | null, pair: RisePairSpec): string {
  const rightOne = pair.answers[pair.right];
  if (alone === "wrong") {
    return `${rightOne} was the right one, so both burst. Paint over the wrong answer. Six questions today.`;
  }
  if (alone === "missed") {
    return "Both burst. Paint the wrong one before they reach the line. Six questions today.";
  }
  return `${rightOne} rose. Six questions today, just like that.`;
}
