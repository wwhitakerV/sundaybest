import { useEffect, useMemo, useRef, useState } from "react";
import { Alert } from "react-native";
import { useRouter } from "expo-router";

import type { Id, ReadingPaper } from "@/types/domain";
import {
  STUDY_TRANSLATION_HREF,
  dayCompleteHref,
  planCompleteHref,
  quickCheckHref,
} from "@/entities/plan";
import { useModalSession } from "@/hooks/use-modal-session";
import { selectionFeedback, successFeedback, tapFeedback } from "@/core/haptics/haptics";
import {
  useCompleteStudyDayMutation,
  useCompleteStudyStepMutation,
} from "@/core/api/study-queries";
import { useUpdateSettingsMutation, useUserSettingsQuery } from "@/core/api/reader-queries";
import { readingTextOffsetSchema } from "@/core/api/contracts";
import {
  STUDY_STEPS,
  getNextStudyAction,
  getPreviousStudyAction,
  getStudyPages,
  describeUnfinished,
  findNextStep,
  isLastStudyPage,
  isReflectAnswered,
  type StudyNavAction,
  type StudyPosition,
  type StudyStepKey,
} from "../logic/study-steps";
import { useReflectionAnswers } from "@/core/storage/reflection-answer-queries";
import { isStudyDone } from "@/entities/study";
import { useRecordPlanOpened } from "./use-record-plan-opened";
import { useStepLanding } from "./use-step-landing";
import { useStudyRoute } from "./use-study-route";

/** Where a study opens before its day has arrived. */
const START: StudyPosition = { step: 0, page: 0 };

/** Daily Study backed by the real API, with private reflection answers on-device only. */
export function useStudySession() {
  const router = useRouter();
  const session = useModalSession();
  const route = useStudyRoute();
  const { planId, dayNumber, plan, day, requestedStep } = route;
  useRecordPlanOpened(planId);
  const settingsQuery = useUserSettingsQuery();
  const updateSettings = useUpdateSettingsMutation();
  const settings = settingsQuery.data?.settings;
  const reflectionIds = useMemo(
    () => day?.reflectionPrompts.map(({ id }) => id) ?? [],
    [day?.reflectionPrompts],
  );
  const reflections = useReflectionAnswers(reflectionIds);
  const completeStep = useCompleteStudyStepMutation(planId, dayNumber);
  const completeDay = useCompleteStudyDayMutation(planId, dayNumber);
  const pages = getStudyPages(day?.reflectionPrompts.length ?? 0, day?.scriptures.length ?? 1);
  // Where the reader is, and in which day. A day opens where
  // `getInitialPosition` says the first time it arrives; from then on the
  // position is the reader's, so a refetch never moves them.
  const [placed, setPlaced] = useState<{ dayId: Id; position: StudyPosition } | null>(null);
  const redirectedToQuiz = useRef<string | null>(null);

  const desiredPosition = getInitialPosition(requestedStep, day?.progress.completedSteps ?? []);
  if (day && placed?.dayId !== day.id) {
    // A day just arrived: place the reader in it (React's "adjust state while
    // rendering", which re-renders at once with no extra commit).
    setPlaced({ dayId: day.id, position: desiredPosition });
  }
  const effectivePosition = day
    ? placed?.dayId === day.id
      ? placed.position
      : desiredPosition
    : (placed?.position ?? START);

  const quickCheckDue = Boolean(day?.quickCheckId && day.progress.status !== "completed");
  // Devotion, Scripture and Pray done — Reflect's optional.
  const allStudyStepsDone = isStudyDone(day?.progress.completedSteps ?? []);
  // Each page landed on records its step; Next only turns the page.
  const landing = useStepLanding({
    dayId: day?.id ?? null,
    completedSteps: day?.progress.completedSteps ?? [],
    pages,
    position: effectivePosition,
    record: (step) => completeStep.mutate(step),
  });

  // Continue resumes the next real thing due. An explicit step route always
  // wins so completed study content can still be revisited from Plan Detail.
  useEffect(() => {
    if (
      !day ||
      requestedStep !== null ||
      !day.quickCheckId ||
      !allStudyStepsDone ||
      !quickCheckDue ||
      redirectedToQuiz.current === day.id
    ) {
      return;
    }
    redirectedToQuiz.current = day.id;
    router.replace(quickCheckHref(planId, dayNumber));
  }, [allStudyStepsDone, day, dayNumber, planId, quickCheckDue, requestedStep, router]);

  // Only finishing the day waits on the server; turning pages never does.
  const busy = completeDay.isPending;
  const redirectingToQuickCheck = Boolean(
    day && requestedStep === null && day.quickCheckId && allStudyStepsDone && quickCheckDue,
  );
  const loading =
    route.loading || settingsQuery.isPending || reflections.loading || redirectingToQuickCheck;

  if (!plan || !day) {
    return {
      found: false,
      loading,
      error: route.error ?? settingsQuery.error,
      retry: route.refetch,
      position: effectivePosition,
      pages,
      busy,
    } as const;
  }

  // Reflect is done once every question's answered — Next pressed or not (it's left, or closed).
  const recordReflect = (answers: readonly string[]) => {
    if (isReflectAnswered(day.progress.completedSteps, answers)) landing.request("reflect");
  };

  // An arrow, not a hoisted function, so it sees `day` as the found day the check above leaves.
  const apply = async (action: StudyNavAction) => {
    if (busy) return;

    if (action.type === "exit") {
      recordReflect(reflectionIds.map((id) => reflections.answerFor(id)));
      session.exit();
      return;
    }

    // Next and Previous only turn the page: landing on it is what records it.
    if (action.type === "move") {
      tapFeedback();
      setPlaced({ dayId: day.id, position: action.to });
      return;
    }

    try {
      // On to the Quick Check's launch, which waits, locked, for any step still to open.
      if (quickCheckDue && day.quickCheckId) {
        tapFeedback();
        router.replace(quickCheckHref(planId, dayNumber));
        return;
      }

      // Steps landed on but still on their way count: each is made sure of first (it's idempotent).
      const asked = landing.asked();
      const unfinished = describeUnfinished([...day.progress.completedSteps, ...asked]);
      if (unfinished) {
        Alert.alert("Not finished yet", unfinished);
        return;
      }
      for (const step of asked) await completeStep.mutateAsync(step);
      const completed = await completeDay.mutateAsync();
      successFeedback();
      // The plan's last day: straight on to the plan's own finish, its last day played there.
      router.replace(
        completed.planCompletedAt ? planCompleteHref(planId) : dayCompleteHref(planId, dayNumber),
      );
    } catch {
      Alert.alert(
        "Couldn't update study",
        "SundayBest couldn't save that progress. Check your connection and try again.",
      );
    }
  };

  return {
    found: true,
    loading,
    error: route.error ?? settingsQuery.error,
    retry: route.refetch,
    dayNumber,
    position: effectivePosition,
    pages,
    isLastPage: isLastStudyPage(effectivePosition, pages),
    /** The last step's way on: on to the day's Quick Check when one's due, otherwise Finish. */
    finishLabel: quickCheckDue && day.quickCheckId ? "Quick Check" : "Finish",
    busy,
    content: {
      day: {
        id: day.id,
        planId: day.planId,
        dayNumber: day.dayNumber,
        reading: day.reading,
        progress: day.progress,
      },
      summary: plan.days.find((planDay) => planDay.dayNumber === dayNumber)?.summary ?? null,
      scripture: day.scripture,
      scriptures: day.scriptures,
      reflections: day.reflectionPrompts,
      prayer: day.prayer,
    },
    answerFor: (reflectionId: Id) => reflections.answerFor(reflectionId),
    changeAnswer: (reflectionId: Id, answer: string) => {
      reflections.changeAnswer(reflectionId, answer);
      recordReflect(
        reflectionIds.map((id) => (id === reflectionId ? answer : reflections.answerFor(id))),
      );
    },
    /** Bible translation, inside the Study: Back returns to the passage. */
    changeTranslation: () => router.push(STUDY_TRANSLATION_HREF),
    previous: () => void apply(getPreviousStudyAction(effectivePosition, pages)),
    next: () => void apply(getNextStudyAction(effectivePosition, pages)),
    close: () => void apply({ type: "exit" }),
    reading: {
      textOffset: settings?.readingTextOffset ?? 0,
      paper: settings?.readingPaper ?? "cloud",
      setTextOffset: (offset: number) => {
        const parsed = readingTextOffsetSchema.safeParse(offset);
        if (!parsed.success || parsed.data === settings?.readingTextOffset) return;
        selectionFeedback();
        updateSettings.mutate({ readingTextOffset: parsed.data });
      },
      setPaper: (paper: ReadingPaper) => {
        if (paper === settings?.readingPaper) return;
        selectionFeedback();
        updateSettings.mutate({ readingPaper: paper });
      },
    },
  } as const;
}

function getInitialPosition(
  requestedStep: StudyStepKey | null,
  completedSteps: readonly StudyStepKey[],
): StudyPosition {
  if (requestedStep) {
    const requestedIndex = STUDY_STEPS.findIndex(({ key }) => key === requestedStep);
    return { step: Math.max(0, requestedIndex), page: 0 };
  }

  // The step to go on with (Reflect passed over once Pray's done); the last, once all's done.
  const next = findNextStep(completedSteps);
  const nextIndex = STUDY_STEPS.findIndex(({ key }) => key === next);
  return { step: nextIndex === -1 ? STUDY_STEPS.length - 1 : nextIndex, page: 0 };
}
