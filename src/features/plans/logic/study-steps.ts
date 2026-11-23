import { joinWithAnd } from "@/utils/text/joinWithAnd";

/**
 * The Daily Study flow, in order. The single source of truth for how many
 * steps there are, what each is called, and how its label aligns under the
 * progress line (the row spreads inward from both ends: the first two
 * labels hug the left of their segment, the last two the right).
 */
export const STUDY_STEPS = [
  { key: "read", label: "Devotion", labelAlign: "left" },
  { key: "scripture", label: "Scripture", labelAlign: "left" },
  { key: "reflect", label: "Reflect", labelAlign: "right" },
  { key: "pray", label: "Pray", labelAlign: "right" },
] as const;

type StudyStep = (typeof STUDY_STEPS)[number];
export type StudyStepKey = StudyStep["key"];

export const STUDY_STEP_COUNT = STUDY_STEPS.length;

/**
 * Where the user is in the flow: a step (0-indexed), and a page within it.
 * Most steps are one page; Scripture has a page per passage, Reflect one per question.
 */
export type StudyPosition = { step: number; page: number };

/** What a Previous or Next press should do from a position. */
export type StudyNavAction =
  { type: "exit" } | { type: "finish" } | { type: "move"; to: StudyPosition };

/**
 * Pages in each step, in order: one each, a page per passage on Scripture
 * and per question on Reflect (at least one each).
 */
export function getStudyPages(reflectionCount: number, scriptureCount: number): number[] {
  return STUDY_STEPS.map((step) => {
    if (step.key === "scripture") return Math.max(1, scriptureCount);
    if (step.key === "reflect") return Math.max(1, reflectionCount);
    return 1;
  });
}

function pagesIn(pages: readonly number[], step: number): number {
  return Math.max(1, pages.at(step) ?? 1);
}

/** The steps a day's study can't be done without — Reflect is optional. */
const REQUIRED_STEPS: readonly StudyStepKey[] = ["read", "scripture", "pray"];

/** Whether a day's study is done: Devotion, Scripture and Pray, in any order — Reflect optional. */
export function isStudyDone(completedSteps: readonly StudyStepKey[]): boolean {
  return REQUIRED_STEPS.every((key) => completedSteps.includes(key));
}

/** The required steps not done yet, by name, in order: what the Quick Check waits for. */
export function stepsLeftToUnlock(completedSteps: readonly StudyStepKey[]): string[] {
  return STUDY_STEPS.filter(
    ({ key }) => REQUIRED_STEPS.includes(key) && !completedSteps.includes(key),
  ).map(({ label }) => label);
}

/**
 * What Finish says while the day can't be finished: the required steps still
 * to open ("Open Devotion and Scripture to finish the day."). Nothing once the
 * study's done.
 */
export function describeUnfinished(completedSteps: readonly StudyStepKey[]): string | null {
  const left = stepsLeftToUnlock(completedSteps);
  return left.length > 0 ? `Open ${joinWithAnd(left)} to finish the day.` : null;
}

/**
 * The step to go on with: the first not done, in order — passing over
 * Reflect once Pray's done, since it's optional. None once the study's done
 * (and Reflect's passed).
 */
export function findNextStep(completedSteps: readonly StudyStepKey[]): StudyStepKey | null {
  const passedReflect = completedSteps.includes("pray");
  return (
    STUDY_STEPS.find(
      ({ key }) => !completedSteps.includes(key) && !(key === "reflect" && passedReflect),
    )?.key ?? null
  );
}

/**
 * Whether Reflect is done without Next: every question has an answer saved
 * (blank doesn't count), and it isn't recorded yet. Steps are recorded in any
 * order.
 */
export function isReflectAnswered(
  completedSteps: readonly StudyStepKey[],
  answers: readonly string[],
): boolean {
  return (
    !completedSteps.includes("reflect") &&
    answers.length > 0 &&
    answers.every((answer) => answer.trim().length > 0)
  );
}

/**
 * The step a page landing completes, if any: Devotion and Pray as their page
 * is landed on, Scripture once every passage's page has been (`seen`, by
 * running page index) — never Reflect, which its answers complete.
 */
export function completedOnLanding(
  step: number,
  pages: readonly number[],
  seen: ReadonlySet<number>,
): StudyStepKey | null {
  const key = STUDY_STEPS.at(step)?.key;
  if (!key || key === "reflect") return null;
  const first = toPageIndex({ step, page: 0 }, pages);
  const all = Array.from({ length: pagesIn(pages, step) }, (_, page) => first + page);
  return all.every((index) => seen.has(index)) ? key : null;
}

/** Whether this is the flow's very last page — where Next finishes the day. */
export function isLastStudyPage({ step, page }: StudyPosition, pages: readonly number[]): boolean {
  return step === STUDY_STEP_COUNT - 1 && page >= pagesIn(pages, step) - 1;
}

/** Next turns the page within a step, then moves to the next step; from the very last page it finishes the day. */
export function getNextStudyAction(
  position: StudyPosition,
  pages: readonly number[],
): StudyNavAction {
  const { step, page } = position;
  if (page < pagesIn(pages, step) - 1) return { type: "move", to: { step, page: page + 1 } };
  if (step >= STUDY_STEP_COUNT - 1) return { type: "finish" };
  return { type: "move", to: { step: step + 1, page: 0 } };
}

/** Previous turns back a page, then to the previous step's last page; from the very first page it leaves the flow. */
export function getPreviousStudyAction(
  position: StudyPosition,
  pages: readonly number[],
): StudyNavAction {
  const { step, page } = position;
  if (page > 0) return { type: "move", to: { step, page: page - 1 } };
  if (step === 0) return { type: "exit" };
  return { type: "move", to: { step: step - 1, page: pagesIn(pages, step - 1) - 1 } };
}

/** A position as one running page number across the whole flow, from 0. */
export function toPageIndex({ step, page }: StudyPosition, pages: readonly number[]): number {
  const before = STUDY_STEPS.slice(0, step).reduce(
    (total, _, index) => total + pagesIn(pages, index),
    0,
  );
  return before + page;
}

/** A running page number back as its step and page — the last page for one past the end. */
export function fromPageIndex(index: number, pages: readonly number[]): StudyPosition {
  let remaining = Math.max(0, index);
  for (let step = 0; step < STUDY_STEP_COUNT; step += 1) {
    const count = pagesIn(pages, step);
    if (remaining < count) return { step, page: remaining };
    remaining -= count;
  }
  const last = STUDY_STEP_COUNT - 1;
  return { step: last, page: pagesIn(pages, last) - 1 };
}
