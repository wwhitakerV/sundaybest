import type { ApiPlanDetail, ApiRecalledQuickCheck } from "@/core/api/contracts";
import { bookOfReference, type BibleMark } from "@/entities/scripture";
import { describeQuickCheckScore, isStudyDone, type QuickCheckDot } from "@/entities/study";
import { addDays } from "@/utils/dates/addDays";
import { formatShortDate } from "@/utils/dates/formatShortDate";

type PlanDay = ApiPlanDetail["days"][number];

/** One day's entry on the list, as it stands: its label over its title, and what it shows. */
export type DayRowView =
  | {
      state: "taken";
      dayNumber: number;
      /** "DAY 3 · ROMANS 5:1–5". */
      label: string;
      title: string;
      /** "8 correct · 2 missed". */
      score: string;
      dots: QuickCheckDot[];
    }
  | {
      state: "ready" | "partway";
      dayNumber: number;
      /** "DAY 2 · READY TO TAKE", in red. */
      label: string;
      title: string;
      action: "Start" | "Continue";
    }
  | {
      state: "studyLeft" | "notOpen";
      dayNumber: number;
      /** "DAY 4 · AFTER THE DAY'S STUDY", "DAY 5 · OPENS FRIDAY". */
      label: string;
      title: string;
    };

/** A plan's part of the list: its name and artwork over its days, in order. */
export type QuickCheckSection = {
  planId: string;
  title: string;
  thumbnailUrl: string | null;
  rows: DayRowView[];
};

/** When a day not open yet opens, as a fact: tomorrow, a weekday this week, else a date. */
function opens(scheduledOn: string | null, today: string): string {
  if (scheduledOn === null) return "Not open yet";
  if (scheduledOn === addDays(today, 1)) return "Opens tomorrow";
  if (scheduledOn <= addDays(today, 6)) {
    const weekday = new Date(`${scheduledOn}T00:00:00.000Z`).toLocaleDateString("en-US", {
      weekday: "long",
      timeZone: "UTC",
    });
    return `Opens ${weekday}`;
  }
  return `Opens ${formatShortDate(`${scheduledOn}T00:00:00.000Z`)}`;
}

/**
 * A day as the list shows it: taken (what it missed, its capsule), ready to
 * take or under way (in red, with its button), or waiting — on its study, or
 * on its date. Null for a day with no Quick Check.
 */
export function describeDayRow(
  day: PlanDay,
  taken: ApiRecalledQuickCheck | undefined,
  today: string,
): DayRowView | null {
  if (day.quickCheckId === null) return null;
  const base = { dayNumber: day.dayNumber, title: day.reading.title };
  const dayLabel = (said: string) => `DAY ${day.dayNumber} · ${said.toUpperCase()}`;
  if (taken) {
    const correct = taken.questions.filter((question) => question.correct).length;
    return {
      ...base,
      state: "taken",
      label: dayLabel(day.scriptureReference.reference),
      score: describeQuickCheckScore(correct, taken.questions.length),
      dots: taken.questions.map((question) => ({
        id: question.id,
        correct: question.correct,
        answered: question.chosen !== null,
      })),
    };
  }
  if (day.progress.status === "locked") {
    return { ...base, state: "notOpen", label: dayLabel(opens(day.progress.scheduledOn, today)) };
  }
  if (!isStudyDone(day.progress.completedSteps)) {
    return { ...base, state: "studyLeft", label: dayLabel("After the day's study") };
  }
  return day.quickCheck?.status === "inProgress"
    ? { ...base, state: "partway", label: `DAY ${day.dayNumber} · IN PROGRESS`, action: "Continue" }
    : { ...base, state: "ready", label: `DAY ${day.dayNumber} · READY TO TAKE`, action: "Start" };
}

/** Whether a plan is on the list: started, never a sample or archived, with Quick Checks — and the one asked for, if one was. */
export function isListed(
  plan: Pick<ApiPlanDetail, "id" | "startedAt" | "isSample" | "quickCheckEnabled" | "status">,
  onlyPlanId: string | null,
): boolean {
  return (
    (onlyPlanId === null || plan.id === onlyPlanId) &&
    plan.startedAt !== null &&
    !plan.isSample &&
    plan.quickCheckEnabled &&
    plan.status !== "archived"
  );
}

const waiting = (section: QuickCheckSection) =>
  section.rows.some((row) => row.state === "ready" || row.state === "partway");

/**
 * The list: every plan started (never a sample, and only with Quick Checks),
 * its days in order — one with a Quick Check waiting to be taken first, then
 * the one taken most lately. Opened for one plan, only that plan.
 */
export function buildQuickCheckList(
  plans: readonly ApiPlanDetail[],
  recalled: readonly ApiRecalledQuickCheck[],
  onlyPlanId: string | null,
  today: string,
): QuickCheckSection[] {
  // Its last Quick Check taken; a plan with none, by when it was started.
  const latest = (planId: string, startedAt: string | null) =>
    recalled
      .filter((quickCheck) => quickCheck.planId === planId)
      .map((quickCheck) => quickCheck.completedAt)
      .sort()
      .at(-1) ??
    startedAt ??
    "";
  const sections = plans
    .filter((plan) => isListed(plan, onlyPlanId))
    .map((plan) => ({
      section: {
        planId: plan.id,
        title: plan.title,
        thumbnailUrl: plan.sermon.thumbnailUrl,
        rows: [...plan.days]
          .sort((a, b) => a.dayNumber - b.dayNumber)
          .flatMap((day) => {
            const taken = recalled.find(
              (quickCheck) =>
                quickCheck.planId === plan.id && quickCheck.dayNumber === day.dayNumber,
            );
            const row = describeDayRow(day, taken, today);
            return row ? [row] : [];
          }),
      },
      latest: latest(plan.id, plan.startedAt),
    }));
  return sections
    .sort(
      (a, b) =>
        Number(waiting(b.section)) - Number(waiting(a.section)) || b.latest.localeCompare(a.latest),
    )
    .map(({ section }) => section);
}

/** The list narrowed to what's typed: a plan by its name, whole, or its days by title or passage. */
export function searchQuickCheckList(
  sections: readonly QuickCheckSection[],
  words: string,
): QuickCheckSection[] {
  const query = words.trim().toLowerCase();
  if (query.length === 0) return [...sections];
  return sections.flatMap((section) => {
    if (section.title.toLowerCase().includes(query)) return [section];
    const rows = section.rows.filter((row) =>
      `${row.title} ${row.label}`.toLowerCase().includes(query),
    );
    return rows.length > 0 ? [{ ...section, rows }] : [];
  });
}

/** The list's last line, a fact: "31 of 40 correct · 4 Quick Checks" — none before any are taken. */
export function describeColophon(recalled: readonly ApiRecalledQuickCheck[]): string | null {
  if (recalled.length === 0) return null;
  const questions = recalled.flatMap((quickCheck) => quickCheck.questions);
  const correct = questions.filter((question) => question.correct).length;
  const count = recalled.length === 1 ? "1 Quick Check" : `${recalled.length} Quick Checks`;
  return `${correct} of ${questions.length} correct · ${count}`;
}

/**
 * Every Quick Check across the Bible, for its picture: each book with what
 * was correct there, then what was missed — each question counted at its own
 * verse, else at its day's passage. A passage that names no book marks none.
 */
export function quickCheckMarks(
  recalled: readonly ApiRecalledQuickCheck[],
): ReadonlyMap<string, readonly BibleMark[]> {
  const tally = new Map<string, { correct: number; missed: number }>();
  for (const quickCheck of recalled) {
    for (const question of quickCheck.questions) {
      const book = bookOfReference(question.reference ?? quickCheck.reference);
      if (book === null) continue;
      const count = tally.get(book) ?? { correct: 0, missed: 0 };
      tally.set(book, {
        correct: count.correct + (question.correct ? 1 : 0),
        missed: count.missed + (question.correct ? 0 : 1),
      });
    }
  }
  return new Map(
    [...tally].map(([book, count]) => [
      book,
      [
        ...(count.correct > 0 ? [{ tone: "correct" as const, weight: count.correct }] : []),
        ...(count.missed > 0 ? [{ tone: "incorrect" as const, weight: count.missed }] : []),
      ],
    ]),
  );
}
