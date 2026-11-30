import type { PlanDay, StudyStep } from "@/types/domain";
import { formatReference } from "@/utils/text/formatReference";
import { describeOpens } from "./plan-days";
import { isStudyDone } from "@/entities/study";
import { STUDY_STEPS, findNextStep } from "./study-steps";
import type { ApiQuickCheckStanding } from "@/core/api/contracts";
import type { DayBarSlot } from "@/ui/organisms/tab-bar/DayBar";

/**
 * Plan Detail's day picked: its four study steps and which are done, its
 * Quick Check, and the line under its title.
 */

/** Whether a day is the one the plan's on now: open, not finished, and its number `currentDayNumber`. */
export function isDayToday(
  day: Pick<PlanDay, "dayNumber" | "status">,
  currentDayNumber: number | null,
): boolean {
  return (
    day.status !== "completed" && day.status !== "locked" && day.dayNumber === currentDayNumber
  );
}

/** The week's slots: a plan runs seven days at most, and the dock always keeps all seven. */
const WEEK = 7;

/**
 * Plan Detail's dock: always seven slots, as a week has — the plan's days,
 * each its number, finished ones in ink, today's dot on the day the plan's
 * on (`currentDayNumber`), locked ones quieter; and past its last day,
 * slots outside it, inert.
 * VoiceOver hears only the plan's days, and when a locked one opens.
 */
export function describeDayPills(
  days: readonly { dayNumber: number; status: string; scheduledOn: string | null }[],
  currentDayNumber: number | null,
  todayDate: string,
): DayBarSlot[] {
  return Array.from({ length: WEEK }, (_, index): DayBarSlot => {
    const number = index + 1;
    const day = days.find((candidate) => candidate.dayNumber === number);
    if (!day) return { kind: "outside", number };
    const done = day.status === "completed";
    const locked = day.status === "locked";
    const today = !done && !locked && number === currentDayNumber;
    const standing = done ? "done" : today ? "today" : locked ? "locked" : null;
    const when = locked ? describeOpens(day, todayDate) : null;
    const opens = when ? `opens ${when}` : null;
    return {
      kind: "day",
      number,
      done,
      locked,
      today,
      accessibilityLabel: [`Day ${number} of ${days.length}`, standing, opens]
        .filter((part) => part !== null)
        .join(", "),
    };
  });
}

/** Where a step stands: done, the next to do, still to come, not open yet, or locked with its day. */
type DayStepStatus = "done" | "current" | "upcoming" | "waiting" | "locked";

/** A step of a day — its four study steps, and its Quick Check if it has one. */
export type DayStepKey = StudyStep | "quickCheck";

/** One of a day's steps: what it's called, what it holds, where it stands, and whether it opens. */
type DayStepLook<Key extends DayStepKey, Status extends DayStepStatus> = {
  key: Key;
  label: string;
  detail: string | null;
  status: Status;
  /** Whether it can be opened — not while its day's locked, nor before it's open. */
  opens: boolean;
  /** What VoiceOver reads: "Read, done, Grace is received". */
  accessibilityLabel: string;
};

/** One of a day's four study steps — never waiting: each is open from the start of its day. */
export type StudyStepLook = DayStepLook<StudyStep, Exclude<DayStepStatus, "waiting">>;

/** A day's Quick Check, for after its study. */
export type QuickCheckLook = DayStepLook<"quickCheck", DayStepStatus>;

const STATUS_WORDS = new Map<DayStepStatus, string>([
  ["done", "done"],
  ["current", "next"],
  ["upcoming", "not done"],
  // Only a Quick Check waits, on its day's Pray.
  ["waiting", "starts after Pray"],
  ["locked", "locked"],
]);

function describeStep<Key extends DayStepKey, Status extends DayStepStatus>(
  key: Key,
  label: string,
  detail: string | null,
  status: Status,
): DayStepLook<Key, Status> {
  const accessibilityLabel = [label, STATUS_WORDS.get(status) ?? null, detail]
    .filter((part) => part !== null)
    .join(", ");
  // A waiting Quick Check opens too: to its launch, locked until the day's study is done.
  const opens = status !== "locked";
  return { key, label, detail, status, opens, accessibilityLabel };
}

function countQuestions(count: number): string {
  return `${count} ${count === 1 ? "question" : "questions"}`;
}

/**
 * What each of a day's steps holds, in a short complete line that names it
 * without giving it away — so each reads as a stage to go into: its
 * reading's title (`getReadingTaste`), its passages (its own first), how
 * many questions it asks you to sit with, and its prayer's title.
 */
export type DayStepTastes = {
  reading: string;
  passages: readonly string[];
  questionCount: number;
  prayer: string;
};

/** About the most a stage's one line holds, in characters, before it would wrap on an SE. */
const STAGE_LINE_CHARS = 32;

/**
 * Scripture's line: the passages the day reads — every one when they fit
 * one line ("Ephesians 2:8–9 · Psalm 23:1–6"), else its own and how many
 * more ("Matthew 13:18–19 and 2 more").
 */
function describePassages(passages: readonly string[]): string | null {
  const [first, ...more] = passages.map(formatReference);
  if (first === undefined) return null;
  const all = [first, ...more].join(" · ");
  return more.length === 0 || all.length <= STAGE_LINE_CHARS
    ? all
    : `${first} and ${more.length} more`;
}

/** Reflect's line: how many questions, said as an invitation. */
function describeQuestions(count: number): string | null {
  if (count <= 0) return null;
  if (count === 1) return "A question to sit with";
  const words = ["Two", "Three", "Four", "Five"];
  return `${words.at(count - 2) ?? String(count)} questions to sit with`;
}

/**
 * A day's four steps, in the order they're studied, each with a taste of
 * what it holds (`DayStepTastes`) and where it stands: done, the next to do
 * (on the day the plan's on, `today`), still to come, or — the day locked —
 * locked, and none open.
 */
export function describeDaySteps(
  day: Pick<PlanDay, "status" | "completedSteps">,
  content: DayStepTastes,
  { today, locked = day.status === "locked" }: { today: boolean; locked?: boolean },
): StudyStepLook[] {
  const { reading, passages, questionCount, prayer } = content;
  const details = new Map<StudyStep, string | null>([
    ["read", reading],
    ["scripture", describePassages(passages)],
    ["reflect", describeQuestions(questionCount)],
    ["pray", prayer],
  ]);
  // The step to go on with, passing over Reflect once Pray's done (it's optional).
  const next = today ? findNextStep(day.completedSteps) : null;
  return STUDY_STEPS.map(({ key, label }) => {
    const status: StudyStepLook["status"] = locked
      ? "locked"
      : day.completedSteps.includes(key)
        ? "done"
        : key === next
          ? "current"
          : "upcoming";
    return describeStep(key, label, details.get(key) ?? null, status);
  });
}

/**
 * A day's Quick Check, for after its study — none without one. Until
 * Devotion, Scripture and Pray are done (Reflect's optional) it waits, opening
 * to its launch with Start locked; then it's the next thing to do,
 * with how many questions it asks, or how many are answered; taken, it's
 * done, with how many were right, and opens to look back on. A locked day's
 * is locked.
 */
export function describeQuickCheckStep(
  day: Pick<PlanDay, "status" | "completedSteps">,
  quiz: ApiQuickCheckStanding | null,
  { locked = day.status === "locked" }: { locked?: boolean } = {},
): QuickCheckLook | null {
  if (!quiz) return null;
  const { status, questionCount, answeredCount, correctCount } = quiz;
  const label = "Quick Check";
  if (locked) {
    return describeStep("quickCheck", label, countQuestions(questionCount), "locked");
  }
  if (status === "completed") {
    return describeStep("quickCheck", label, `${correctCount} of ${questionCount} correct`, "done");
  }
  if (!isStudyDone(day.completedSteps)) {
    // Until Devotion, Scripture and Pray are done (Reflect's optional) it opens to its launch,
    // Start locked; the line stays the count.
    return describeStep("quickCheck", label, countQuestions(questionCount), "waiting");
  }
  return describeStep(
    "quickCheck",
    label,
    status === "inProgress"
      ? `${answeredCount} of ${questionCount} answered`
      : countQuestions(questionCount),
    "current",
  );
}
