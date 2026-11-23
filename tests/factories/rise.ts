import type { RiseRun } from "@/entities/rise/logic/rise-run";
import type { RisePairSpec } from "@/entities/rise/logic/rise-setup";

type RunQuestion = RiseRun["questions"][number];

/** A run's question: the left answer right, crossed out as `marked` says, at `markedAt`. */
export function runQuestion(overrides: Partial<RunQuestion> = {}): RunQuestion {
  return {
    id: "q",
    answers: ["Sun", "Moon"],
    right: 0,
    marked: 1,
    markedAt: 2000,
    ...overrides,
  };
}

/** A kept run of six, each as `each` says, in the version given. */
export function riseRun(version: 1 | 2, each: Partial<RunQuestion>[]): RiseRun {
  return {
    version,
    questions: each.map((overrides, index) => runQuestion({ id: `q${index + 1}`, ...overrides })),
  };
}

/** Six pairs, each the left answer right. */
export function sixPairs(): RisePairSpec[] {
  return Array.from({ length: 6 }, (_, index) => ({
    question: `Question ${index + 1}?`,
    answers: ["Right", "Wrong"],
    right: 0,
  }));
}
