import { formatSpare, type RisePairSpec } from "@/entities/rise";
import type { CoachOutcome, CoachState } from "./coach";

type Copy = { title: string; detail: string; action: string | null };

/** A pair's right answer and its wrong one. */
function answersOf(pair: RisePairSpec) {
  return { right: pair.answers[pair.right], wrong: pair.answers[pair.right === 0 ? 1 : 0] };
}

/** At the first freeze: the wrong answer named, and the move — or why the last try won't do. */
function paintCopy(state: CoachState, pair: RisePairSpec): Copy {
  const { right, wrong } = answersOf(pair);
  if (state.nudge === "tap") {
    return {
      title: "Draw across it. A tap won't count.",
      detail: `Drag your finger over ${wrong}.`,
      action: null,
    };
  }
  if (state.nudge === "right") {
    return {
      title: `${right} is the correct one. Let it rise.`,
      detail: `Draw any mark on ${wrong} instead.`,
      action: null,
    };
  }
  return {
    title: `${wrong} is the wrong one.`,
    detail: "Draw any mark on it, before the line.",
    action: null,
  };
}

/** At the second freeze: a wrong pick on purpose — the right answer to mark, and watch. */
function pickCopy(state: CoachState, pair: RisePairSpec): Copy {
  const { right } = answersOf(pair);
  if (state.nudge === "tap") {
    return {
      title: "Draw across it. A tap won't count.",
      detail: `Drag your finger over ${right}.`,
      action: null,
    };
  }
  if (state.nudge === "wrong") {
    return {
      title: `Mark ${right} this time.`,
      detail: "Just this once, to see what a wrong pick does.",
      action: null,
    };
  }
  return {
    title: "Now see a wrong pick.",
    detail: `Mark ${right} this time, the correct answer, and watch.`,
    action: null,
  };
}

/** Under "You're ready.": how the unaided pair went, and what to remember if it burst. */
function readyDetail(alone: CoachOutcome | null, pair: RisePairSpec): string {
  const { right } = answersOf(pair);
  if (alone === "wrong") {
    return `${right} was the correct one, so both burst. Draw any mark on the wrong answer. Six questions today.`;
  }
  if (alone === "missed") {
    return "Both burst. Mark the wrong one before they reach the line. Six questions today.";
  }
  return `${right} rose. Six questions today, just like that.`;
}

/**
 * What the coach says on a step: a big line, a smaller one, and its button,
 * if it has one — or nothing. Its last button leads into today's six, or
 * back to today's result once it's played.
 */
export function coachCopy(
  state: CoachState,
  pairs: readonly RisePairSpec[],
  dayPlayed = false,
): Copy | null {
  const [first, second, third] = pairs;
  if (!first || !second || !third) return null;
  switch (state.step) {
    case "paint":
      return paintCopy(state, first);
    case "saved":
      return {
        title: `${answersOf(first).right} rose with ${formatSpare(state.spareMs ?? 0)} to spare.`,
        detail: "The quicker you mark, the more time you keep.",
        action: "Next",
      };
    case "pick":
      return pickCopy(state, second);
    case "splat":
      return {
        title: `${answersOf(second).wrong} got through.`,
        detail:
          "Its paint stays on the board. The more you get wrong, the harder the next questions are to see.",
        action: "Try one on your own",
      };
    case "ready":
      return {
        title: "You're ready.",
        detail: readyDetail(state.alone, third),
        action: dayPlayed ? "See your result" : "Play today's six",
      };
    default:
      return null;
  }
}
