import { useEffect } from "react";
import { useRouter } from "expo-router";

import type { ApiPlanDetail } from "@/core/api/contracts";
import { usePlanQuery, useStartPlanMutation } from "@/core/api/plan-queries";
import { useStudyDayQuery } from "@/core/api/study-queries";
import { describePlanHero, quickCheckHref, studyHref } from "@/entities/plan";
import { selectionFeedback, tapFeedback } from "@/core/haptics/haptics";
import { useToday } from "@/core/store";
import { describeDayPills, type DayStepKey } from "../logic/day-rail";
import { describeNextStep, nextStepOf, openDayOf } from "../logic/next-step";
import { describePlanAbout } from "../logic/plan-about";
import { describeFolio, describeIssue } from "../logic/plan-library";
import { isStudyDone } from "@/entities/study";
import { findNextStep } from "../logic/study-steps";
import { usePlanMoreMenu } from "./use-plan-more-menu";
import { useSelectedDay } from "./use-selected-day";
import { useClearReadyBuild } from "./use-clear-ready-build";
import { usePrefetch } from "@/core/api/prefetch";

/**
 * One plan, as its page shows it — Plan Overview, and the library's lead:
 * its days in the dock, the day shown, the sermon it was made from and
 * About this plan, its menu, and every way into its study; and for
 * the library's lead (`issue`), its folio and the step waiting. Backed by
 * the API's plan detail.
 */
export function usePlanDetail(planId: string) {
  const router = useRouter();
  const planQuery = usePlanQuery(planId);
  useClearReadyBuild(planId);
  const startMutation = useStartPlanMutation();
  const plan = planQuery.data?.plan ?? null;
  const more = usePlanMoreMenu(planId);
  const days = plan?.days ?? [];
  const currentDayNumber = plan?.progress.currentDayNumber ?? null;
  // Today's date: a locked day whose date has come waits on the day before.
  const todayDate = useToday();
  const { selectedNumber, pickDay, selected } = useSelectedDay({
    days,
    currentDayNumber,
    quickCheckEnabled: plan?.quickCheckEnabled ?? false,
    planReady: plan?.status === "ready",
    planFinished: plan?.status === "completed",
    todayDate,
  });

  const currentDay = plan?.currentDay ?? null;
  // The step waiting, in its own words — the day's Scripture fetched only when that's the step.
  const waitingDay = plan ? openDayOf(plan) : null;
  const versesWanted = waitingDay !== null && nextStepOf(waitingDay) === "scripture";
  const studyDay = useStudyDayQuery(planId, versesWanted ? waitingDay.dayNumber : 0).data?.day;
  // Continue opens already loaded: today's study is fetched while the plan's read.
  const prefetch = usePrefetch();
  const openDay =
    currentDay && currentDay.status !== "locked" && plan?.status === "active"
      ? currentDay.dayNumber
      : null;
  useEffect(() => {
    if (planId && openDay !== null) prefetch.studyDay(planId, openDay);
  }, [planId, openDay, prefetch]);
  // Today's day done and the next not open yet: Continue says when it opens.
  const waiting = plan?.status === "active" && currentLockedDay(plan) !== null;
  const words =
    plan && currentDay
      ? describePlanHero({
          status: plan.status,
          currentDay: currentDay.dayNumber,
          totalDays: plan.lengthDays,
          dayTitle: currentDay.title,
          minutes: currentDay.estimatedMinutes,
          waiting,
        })
      : plan?.status === "completed" && plan.days.at(-1)
        ? describePlanHero({
            status: "completed",
            currentDay: plan.lengthDays,
            totalDays: plan.lengthDays,
            dayTitle: plan.days.at(-1)?.reading.title ?? plan.title,
            minutes: plan.days.at(-1)?.estimatedMinutes ?? 1,
          })
        : null;

  const openCurrentDay = () => {
    if (!plan || startMutation.isPending) return;
    // A day not open yet is shown, locked, where it sits — never opened into
    // a screen that can only say so.
    const lockedDay = currentLockedDay(plan);
    if (lockedDay !== null) {
      if (lockedDay !== selectedNumber) selectionFeedback();
      pickDay(lockedDay);
      return;
    }
    tapFeedback();
    if (plan.status === "ready") {
      startMutation.mutate(plan.id, {
        onSuccess: ({ plan: startedPlan }) => openCurrentStudy(router, startedPlan),
      });
      return;
    }
    openCurrentStudy(router, plan);
  };

  if (!plan) {
    return {
      found: false,
      loading: planQuery.isPending,
      error: planQuery.error,
      retry: () => void planQuery.refetch(),
      continueLabel: null,
      continueWaiting: false,
      openCurrentDay,
    } as const;
  }

  // Its Scripture for the folio, and its first takeaway for when no step's waiting.
  const issueLines = describeIssue(plan);

  return {
    found: true,
    loading: false,
    error: null,
    retry: () => void planQuery.refetch(),
    planId,
    /**
     * The plan leading the library (`PlanIssue`): its folio, and the step
     * waiting in its own words — its first takeaway when nothing is.
     */
    issue: words && {
      folio: describeFolio(plan, issueLines.passage),
      standfirst:
        (waitingDay && describeNextStep(waitingDay, studyDay?.scripture.verses ?? null)) ??
        issueLines.standfirst,
    },
    continueLabel: words?.action ?? null,
    continueWaiting: waiting,
    about: describePlanAbout(plan.about),
    /** The sermon it was made from, opening About this plan: its title, the channel that posted it, its artwork. */
    sermon: {
      title: plan.title,
      channel: plan.sermon.church,
      thumbnailUrl: plan.sermon.thumbnailUrl,
    },
    /** Its days in the dock (`DayBar`): always seven slots, and the one shown. */
    dayPills: describeDayPills(
      days.map((day) => ({
        dayNumber: day.dayNumber,
        status: day.progress.status,
        scheduledOn: day.progress.scheduledOn,
      })),
      currentDayNumber,
      todayDate,
    ),
    selectedNumber,
    selected,
    pickDay: (dayNumber: number) => {
      if (dayNumber !== selectedNumber) selectionFeedback();
      pickDay(dayNumber);
    },
    openCurrentDay,
    more,
    openStep: (key: DayStepKey) => {
      if (!selected || startMutation.isPending) return;
      tapFeedback();

      const open = (startedPlan: ApiPlanDetail) => {
        if (key === "quickCheck") {
          router.push(quickCheckHref(startedPlan.id, selected.day.dayNumber));
          return;
        }
        router.push(studyHref(startedPlan.id, selected.day.dayNumber, key));
      };

      // A ready/sample plan becomes the user's enrollment before any study
      // route opens. Without this, tapping Read directly (rather than the hero
      // Start button) would ask the study API for a day the user has not yet
      // started and correctly receive an access error.
      if (plan.status === "ready") {
        startMutation.mutate(plan.id, {
          onSuccess: ({ plan: startedPlan }) => open(startedPlan),
        });
        return;
      }

      open(plan);
    },
  } as const;
}

/** The day Continue would open, when it isn't open yet; otherwise null. */
function currentLockedDay(plan: ApiPlanDetail): number | null {
  const day = plan.days.find((candidate) => candidate.dayNumber === plan.progress.currentDayNumber);
  return day?.progress.status === "locked" && plan.status !== "ready" ? day.dayNumber : null;
}

function openCurrentStudy(router: ReturnType<typeof useRouter>, plan: ApiPlanDetail): void {
  const day =
    plan.days.find((candidate) => candidate.dayNumber === plan.progress.currentDayNumber) ??
    plan.days.find((candidate) => candidate.progress.status !== "completed") ??
    plan.days.at(-1);
  if (!day) return;

  // Devotion, Scripture and Pray done (Reflect's optional): on to the Quick Check's launch.
  if (
    isStudyDone(day.progress.completedSteps) &&
    day.quickCheck &&
    day.progress.status !== "completed"
  ) {
    router.push(quickCheckHref(plan.id, day.dayNumber));
    return;
  }

  const nextStep = findNextStep(day.progress.completedSteps) ?? "read";
  router.push(studyHref(plan.id, day.dayNumber, nextStep));
}
