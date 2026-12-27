import { RISE } from "./rise-rules";
import type { RisePairSpec } from "./rise-setup";

/** The coached practice round, before the first real game: the first pair coached, the second alone — plain enough to learn the twist on. */
export const RISE_PRACTICE: readonly RisePairSpec[] = [
  { question: "Which is a fruit?", answers: ["Apple", "Brick"], right: 0 },
  { question: "Which is frozen water?", answers: ["Ice", "Steam"], right: 0 },
  { question: "Which is a colour?", answers: ["Green", "Spoon"], right: 0 },
];

/** The practice round's pace: both pairs at the game's opening five seconds. */
export const RISE_PRACTICE_PACE: readonly number[] = [RISE.riseMs];

/** Home's preview plays these — never a real day's, so it gives nothing away. */
export const RISE_DEMO: RisePairSpec[] = [
  { question: "Which can fly?", answers: ["Turtle", "Eagle"], right: 1 },
  { question: "Which is bigger?", answers: ["Sun", "Moon"], right: 0 },
  { question: "Which is frozen water?", answers: ["Ice", "Steam"], right: 0 },
  { question: "Which has more legs?", answers: ["Ant", "Spider"], right: 1 },
  { question: "Which is a mammal?", answers: ["Whale", "Shark"], right: 0 },
  { question: "Which melts in the sun?", answers: ["Stone", "Snow"], right: 1 },
];

/** A loop of points round a middle, a little past one turn, as a hand closes a circle: [x, y, …]. */
export function loopAround(
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  points: number,
): number[] {
  const out: number[] = [];
  for (let i = 0; i <= points; i += 1) {
    const angle = -Math.PI / 2 + (i / points) * Math.PI * 2 * 1.08;
    out.push(cx + Math.cos(angle) * rx, cy + Math.sin(angle) * ry);
  }
  return out;
}

/**
 * A frantic scribble over the whole balloon: back and forth, top to bottom,
 * each row as wide as the balloon is there, inside its edge: [x, y, …].
 */
export function scribbleOver(rows: number): number[] {
  const out: number[] = [];
  for (let i = 0; i < rows; i += 1) {
    const y = -0.72 + (i / (rows - 1)) * 1.32;
    const reach = 0.76 * Math.sqrt(Math.max(0, 1 - y * y));
    const side = i % 2 === 0 ? -1 : 1;
    out.push(side * reach, y, -side * reach, y + 0.07);
  }
  return out;
}
