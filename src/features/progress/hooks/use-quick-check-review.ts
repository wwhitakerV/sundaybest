import { Alert } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";

import { usePlanQuery } from "@/core/api/plan-queries";
import { useQuizSessionQuery, useRetakeQuizMutation } from "@/core/api/quiz-queries";
import { useQuickChecksQuery } from "@/core/api/reader-queries";
import { useStudyDayQuery } from "@/core/api/study-queries";
import { tapFeedback } from "@/core/haptics/haptics";
import { parseStudyParams, quickCheckHref, studyHref } from "@/entities/plan";
import { describeDayQuickCheck } from "@/entities/study";
import {
  describeDayHead,
  dockAction,
  takenDays,
  type DayStanding,
} from "../logic/quick-check-review-page";

/**
 * One day's Quick Check, reviewed whole — pushed from the Quick Check list:
 * its plan, its day's heading and score, and every question as Day complete
 * reviews it. One way on, in the dock: retake it — or go on with a retake
 * left part-way, or, never taken, open its study.
 */
export function useQuickCheckReview() {
  const router = useRouter();
  const asked = parseStudyParams(useLocalSearchParams());
  const planId = asked?.planId ?? "";
  const dayNumber = asked?.dayNumber ?? 0;

  const query = useQuickChecksQuery();
  const planQuery = usePlanQuery(planId);
  const taken = takenDays(query.data?.quickChecks ?? [], planId).get(dayNumber);
  const sessionQuery = useQuizSessionQuery(taken?.quizId ?? "", taken !== undefined);
  const studyQuery = useStudyDayQuery(taken ? planId : "", dayNumber);
  const retake = useRetakeQuizMutation();

  const plan = planQuery.data?.plan ?? null;
  const day = plan?.days.find((candidate) => candidate.dayNumber === dayNumber) ?? null;
  const session = sessionQuery.data ?? null;
  // Known only once its Quick Check is in: never "part-way" while it's on its way, or failed.
  const standing: DayStanding | "loading" | "error" = !taken
    ? "untaken"
    : session === null
      ? sessionQuery.isError
        ? "error"
        : "loading"
      : session.score
        ? "finished"
        : "partway";
  const study = studyQuery.data?.day ?? null;
  const review = session?.score
    ? describeDayQuickCheck(
        session,
        session.score,
        study ? [study.scripture, ...study.supportingScriptures] : [],
      )
    : null;

  return {
    loading: query.isPending || planQuery.isPending,
    error:
      (query.data === undefined ? query.error : null) ??
      (planQuery.data === undefined ? planQuery.error : null),
    retry: () => {
      void query.refetch();
      void planQuery.refetch();
    },
    /** The day asked for isn't one this plan has. */
    missing: asked === null || (plan !== null && day === null),
    /** The header's title: the day. */
    title: dayNumber > 0 ? `Day ${dayNumber}` : "Quick Check",
    /** The plan it's from, small, over the day: its artwork and name. */
    folio: plan ? { title: plan.title, thumbnailUrl: plan.sermon.thumbnailUrl } : null,
    head: day
      ? describeDayHead({
          dayNumber,
          title: day.reading.title,
          reference: day.scriptureReference.reference,
        })
      : null,
    standing,
    /** The day's Quick Check, reviewed: null until it's in, or when it's not finished. */
    review,
    retryReview: () => void sessionQuery.refetch(),
    /** The dock's one button — none until the day's standing is known. */
    dock:
      day && standing !== "loading" && standing !== "error"
        ? dockAction(standing, dayNumber)
        : null,
    busy: retake.isPending,
    /** The dock's button: retake the day, go on with it, or open its study. */
    act: async () => {
      if (!day || retake.isPending || standing === "loading" || standing === "error") return;
      tapFeedback();
      if (standing === "untaken") {
        router.push(studyHref(planId, dayNumber));
        return;
      }
      if (standing === "finished" && taken) {
        try {
          await retake.mutateAsync(taken.quizId);
        } catch {
          Alert.alert(
            "Couldn't start it again",
            "SundayBest couldn't reach your data. Check your connection and try again.",
          );
          return;
        }
      }
      router.push(quickCheckHref(planId, dayNumber));
    },
    back: () => router.back(),
  } as const;
}
