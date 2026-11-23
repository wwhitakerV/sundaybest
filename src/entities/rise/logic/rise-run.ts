import { z } from "zod";

import type { RiseQuestion } from "./rise-day";
import { RISE, riseMsOf } from "./rise-rules";

/** A tenth of a second: the grain times are kept and shown in. */
const TENTH = 100;

/**
 * A day's run of RISE as it's kept on the phone (`game_results.detail`):
 * every question by its id, its answers in the order they were shown, which
 * was right, which was crossed out (-1: neither) and how far into its rise
 * that mark was last made — enough to score it again, to replay it, and to
 * rank it. Read back, it's parsed, never trusted.
 */
const runSchema = z.object({
  // 1: played when every pair rose in five seconds; 2: at today's pace, the last two quicker.
  version: z.union([z.literal(1), z.literal(2)]),
  questions: z.array(
    z.object({
      id: z.string(),
      answers: z.tuple([z.string(), z.string()]),
      right: z.union([z.literal(0), z.literal(1)]),
      marked: z.number().int().min(-1).max(1),
      markedAt: z.number().nonnegative(),
    }),
  ),
});

export type RiseRun = z.infer<typeof runSchema>;
type RunQuestion = RiseRun["questions"][number];

/** How a question went: the wrong one crossed out, the right one, or neither. */
export type RiseVerdict = "right" | "wrong" | "missed";

/** A day's run, from its questions and the marks the board ended with. */
export function makeRiseRun(
  questions: readonly RiseQuestion[],
  marks: readonly { marked: number; markedAt: number }[],
): RiseRun {
  return {
    version: 2,
    questions: questions.map((question, index) => ({
      id: question.id,
      answers: question.answers,
      right: question.right,
      marked: marks.at(index)?.marked ?? -1,
      // Kept to the tenth of a second it's shown in, so the times shown always add up.
      markedAt:
        Math.round((marks.at(index)?.markedAt ?? riseMsOf(RISE.pace, index)) / TENTH) * TENTH,
    })),
  };
}

/** A kept run, read back — or null, when there's none or it isn't understood. */
export function readRiseRun(detail: string | null | undefined): RiseRun | null {
  if (!detail) return null;
  try {
    const parsed = runSchema.safeParse(JSON.parse(detail));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

/** How one question went. */
export function verdictOf(question: RunQuestion): RiseVerdict {
  if (question.marked === -1) return "missed";
  return question.marked === question.right ? "wrong" : "right";
}

/** The score: right answers — the wrong one crossed out. */
export function scoreOf(run: RiseRun): number {
  return run.questions.filter((question) => verdictOf(question) === "right").length;
}

/**
 * Time to spare, the tiebreaker: for each right answer, what was left of its
 * pair's rise when its final mark went down — changing one's mind costs —
 * all told. One that burst banks nothing. More is better, as the score is.
 * Measured in the game's own time, step by step, so a slower phone isn't
 * penalised; kept to the tenth, so the times shown always add up.
 */
export function spareMs(run: RiseRun): number {
  return run.questions.reduce((total, _question, index) => total + questionSpareMs(run, index), 0);
}

/**
 * The pace a run was played at: five seconds a pair for one kept before the
 * last two quickened (version 1), so a day already played keeps its score
 * and replays as it was.
 */
export function runPace(run: RiseRun): readonly number[] {
  return run.version === 1 ? RISE.legacyPace : RISE.pace;
}

/** What one question left to spare: the rest of its own rise, if it rose; nothing if it burst. */
export function questionSpareMs(run: RiseRun, index: number): number {
  const question = run.questions.at(index);
  if (!question || verdictOf(question) !== "right") return 0;
  return riseMsOf(runPace(run), index) - question.markedAt;
}
