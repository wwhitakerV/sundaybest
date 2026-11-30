/** A Daily Study step, by its key. */
type StudyStepKey = "read" | "scripture" | "reflect" | "pray";

/** The steps a day's study can't be done without — Reflect is optional. */
export const REQUIRED_STUDY_STEPS: readonly StudyStepKey[] = ["read", "scripture", "pray"];

/** Whether a day's study is done: Devotion, Scripture and Pray, in any order — Reflect optional. */
export function isStudyDone(completedSteps: readonly StudyStepKey[]): boolean {
  return REQUIRED_STUDY_STEPS.every((key) => completedSteps.includes(key));
}
