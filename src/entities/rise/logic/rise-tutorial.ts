import { loopAround, scribbleOver } from "./rise-demo";
import type { RisePairSpec } from "./rise-setup";

/**
 * RISE's walkthrough, from which Home's game card takes its stills
 * (Home's key art): one pair, played on two clocks — the walkthrough's, which always runs, and the
 * board's, which stops while a finger does what the player will do — so the
 * world plays, pauses for the move, then plays on:
 *
 * 1. `rise` — the pair rises: "Let the right answer rise."
 * 2. `freeze` — the board holds; a fingertip lands, paints over the wrong
 *    answer, then taps the right one, which leaves no mark, and lifts.
 * 3. `line` — the board plays on at the game's own speed to the line: the
 *    wrong one pops, the right one rises on, green, with its time kept.
 * 4. `tally` — the whole game in a line: six questions, thirty seconds.
 * 5. `rest` — a beat on what it left, before it starts again.
 *
 * It can paint a different mark each loop — a strike, a scribble, a swirl, a
 * ring. Pure: Home's key art (`riseKeyArt`) draws on it.
 */

/** Its pair: never a real day's. */
export const RISE_TUTORIAL_PAIR: RisePairSpec = {
  question: "Which is bigger?",
  answers: ["Sun", "Moon"],
  right: 0,
};

/** The side the finger paints over: the wrong answer. */
export const TUTORIAL_WRONG_SIDE = RISE_TUTORIAL_PAIR.right === 0 ? 1 : 0;

/** When each part ends, and the finger's moments within the freeze (ms into a loop). */
export const TUTORIAL = {
  riseUntil: 2000,
  /** The fingertip setting down by the wrong answer, then painting over it. */
  landUntil: 2200,
  strokeFrom: 2200,
  strokeTo: 3000,
  /** Moving across to the right answer, tapping it, and holding before lifting away. */
  tapFrom: 3150,
  tapTo: 3350,
  liftFrom: 3550,
  freezeUntil: 3700,
  lineUntil: 7200,
  tallyUntil: 10400,
  loopMs: 11500,
};

/** A swirl in to the middle, as a doodle: [x, y, …]. */
function swirl(turns: number, points: number): number[] {
  const out: number[] = [];
  for (let i = 0; i <= points; i += 1) {
    const share = i / points;
    const angle = share * turns * Math.PI * 2;
    const reach = 0.62 * (1 - share * 0.85);
    out.push(Math.cos(angle) * reach, -0.08 + Math.sin(angle) * reach * 0.9);
  }
  return out;
}

/**
 * The marks it paints, one a loop, each one stroke in the balloon's shares
 * (`rise-pen`): a confident strike across it, a scribble over it, a swirl, a ring.
 */
export const RISE_TUTORIAL_MARKS: readonly (readonly number[])[] = [
  [-0.72, -0.22, 0.72, 0.18],
  scribbleOver(6),
  swirl(2.2, 28),
  loopAround(0, -0.05, 0.5, 0.45, 18),
];

export type TutorialPhase = "rise" | "freeze" | "line" | "tally" | "rest";

/**
 * The fingertip: which answer it's at, how far along its stroke (0–1, whole
 * once drawn), how far across from the stroke's end to the right answer
 * (0–1), its tap's ripple (0–1, or -1 without one), how solid it is, and
 * whether it's painting.
 */
export type TutorialPen = {
  side: "wrong" | "right";
  share: number;
  travel: number;
  ripple: number;
  opacity: number;
  drawing: boolean;
};

/** A finger's flick: quickening into the stroke, easing off at its end. */
function flick(t: number): number {
  "worklet";
  return t < 0.5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2;
}

/** How far `t` is from `from` to `to`, 0–1. */
function between(t: number, from: number, to: number): number {
  "worklet";
  return Math.min(1, Math.max(0, (t - from) / (to - from)));
}

/** Where the fingertip is, `t` ms into a loop: only during the freeze. */
function penAt(t: number): TutorialPen | null {
  "worklet";
  const T = TUTORIAL;
  if (t < T.riseUntil || t >= T.freezeUntil) return null;
  const base = { share: 0, travel: 0, ripple: -1, opacity: 1, drawing: false };
  if (t < T.landUntil) {
    return { ...base, side: "wrong", opacity: between(t, T.riseUntil, T.landUntil) };
  }
  if (t < T.strokeTo) {
    return {
      ...base,
      side: "wrong",
      share: flick(between(t, T.strokeFrom, T.strokeTo)),
      drawing: true,
    };
  }
  if (t < T.tapFrom) {
    return { ...base, side: "right", share: 1, travel: flick(between(t, T.strokeTo, T.tapFrom)) };
  }
  const ripple = t < T.tapTo ? between(t, T.tapFrom, T.tapTo) : -1;
  const opacity = 1 - between(t, T.liftFrom, T.freezeUntil);
  return { ...base, side: "right", share: 1, travel: 1, ripple, opacity };
}

/**
 * The walkthrough `t` ms into loop number `loop`: its part, the caption
 * showing (-1 for none), where the board's own clock is — held through the
 * freeze — the fingertip, and which mark this loop paints.
 */
export function tutorialAt(
  t: number,
  loop: number,
): {
  phase: TutorialPhase;
  caption: number;
  gameMs: number;
  pen: TutorialPen | null;
  mark: number;
} {
  "worklet";
  const T = TUTORIAL;
  const frozen = T.freezeUntil - T.riseUntil;
  const gameMs = t < T.riseUntil ? t : t < T.freezeUntil ? T.riseUntil : t - frozen;
  const phase: TutorialPhase =
    t < T.riseUntil
      ? "rise"
      : t < T.freezeUntil
        ? "freeze"
        : t < T.lineUntil
          ? "line"
          : t < T.tallyUntil
            ? "tally"
            : "rest";
  const caption = ["rise", "freeze", "line", "tally"].indexOf(phase);
  return { phase, caption, gameMs, pen: penAt(t), mark: loop % RISE_TUTORIAL_MARKS.length };
}
