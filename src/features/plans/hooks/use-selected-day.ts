import { useState } from "react";

import type { ApiPlanDaySummary } from "@/core/api/contracts";
import { describeDaySteps, describeQuickCheckStep, isDayToday } from "../logic/day-rail";
import {
  describeContinue,
  describeDayMeta,
  describeHeaderTitle,
  getReadingTaste,
} from "../logic/plan-days";

/**
 * The day Plan Detail shows — the day the plan's on, unless another's
 * picked; the last day once the plan's finished: its header title, its
 * summary, its minutes (and when it finished), its stages each with a short
 * line naming what's in it (its Quick Check last, as one of them), and its
 * way on.
 */
export function useSelectedDay(input: {
  days: readonly ApiPlanDaySummary[];
  currentDayNumber: number | null;
  quickCheckEnabled: boolean;
  /** Not started yet: its day is started, not continued, and the study isn't open to it. */
  planReady: boolean;
  /** Finished: it opens on its first day, to look back through from the start. */
  planFinished: boolean;
  /** Today, as a date: a locked day whose date has come waits on the day before. */
  todayDate: string;
}) {
  const { days, currentDayNumber, quickCheckEnabled, planReady, planFinished, todayDate } = input;
  const [pickedDay, setPickedDay] = useState<number | null>(null);
  const opensOn = planFinished ? (days[0]?.dayNumber ?? null) : currentDayNumber;
  const selectedNumber = pickedDay ?? opensOn ?? days.at(-1)?.dayNumber ?? 1;
  const day = days.find((candidate) => candidate.dayNumber === selectedNumber) ?? null;
  const pickDay = (dayNumber: number) => setPickedDay(dayNumber);

  if (!day) return { selectedNumber, pickDay, selected: null };

  const normalized = {
    dayNumber: day.dayNumber,
    status: day.progress.status,
    completedSteps: day.progress.completedSteps,
    completedAt: day.progress.completedAt,
    scheduledOn: day.progress.scheduledOn,
    quickCheckStatus: quickCheckEnabled ? (day.quickCheck?.status ?? null) : null,
  } as const;
  const today = isDayToday(normalized, currentDayNumber);
  const steps = describeDaySteps(
    normalized,
    {
      reading: getReadingTaste(day.reading.paragraphs),
      passages: day.scriptureReferences.map(({ reference }) => reference),
      questionCount: day.reflectionPrompts.length,
      prayer: day.prayer.title,
    },
    { today },
  );
  const quickCheck = describeQuickCheckStep(normalized, quickCheckEnabled ? day.quickCheck : null);
  const allSteps = quickCheck ? [...steps, quickCheck] : steps;

  return {
    selectedNumber,
    pickDay,
    selected: {
      day,
      headerTitle: describeHeaderTitle(normalized, { today }),
      summary: day.summary,
      meta: describeDayMeta({
        minutes: day.estimatedMinutes,
        finishedAt: normalized.status === "completed" ? normalized.completedAt : null,
      }),
      steps: allSteps,
      continue: describeContinue(normalized, { planReady, todayDate }),
    },
  };
}
