import { STUDY_TRANSLATION_HREF, planCompleteHref } from "@/entities/plan";
import { pickKeyVerse } from "@/entities/scripture";
import { useRemindersQuery } from "@/core/api/reader-queries";
import { useQuizSessionQuery } from "@/core/api/quiz-queries";
import { usesTwentyFourHourClock } from "@/core/localization/clock";
import { useReflectionAnswers } from "@/core/storage/reflection-answer-queries";
import { useToday } from "@/core/store";
import { usePlanPlanet } from "@/features/progress";
import { useModalSession } from "@/hooks/use-modal-session";
import { useRouter } from "expo-router";
import { describeDayQuickCheck } from "@/entities/study";
import { describeUpNext } from "../logic/day-complete";
import { describePlanAbout } from "../logic/plan-about";
import { useStudyRoute } from "./use-study-route";

/**
 * A day's finish page: the day done, and its plan's planet with what the day
 * grew playing (`usePlanPlanet`; held whole on the day that finishes the
 * plan, which breaks on Plan complete); then its review — its passage and key
 * verse, what was written for it (from this phone), its Quick Check (what was
 * remembered, every answer in the order asked), and what's next. Done goes on to
 * Plan complete, or slides the study away, back to where it was started.
 */
export function useDayComplete() {
  const router = useRouter();
  const session = useModalSession();
  const today = useToday();
  const route = useStudyRoute();
  const { planId, dayNumber, plan, day } = route;

  const remindersQuery = useRemindersQuery();
  const quizId = day?.quickCheckId ?? "";
  const quizQuery = useQuizSessionQuery(quizId, quizId.length > 0);
  const answers = useReflectionAnswers(day?.reflectionPrompts.map((prompt) => prompt.id) ?? []);

  const planet = usePlanPlanet(plan ?? null, {
    newDay: dayNumber,
    holdOpen: plan?.status === "completed",
  });
  const loading = route.loading || remindersQuery.isPending;

  if (!plan || !day) {
    return {
      found: false,
      loading,
      dayNumber,
      error: route.error,
      retry: async () => {
        await Promise.all([route.refetch(), remindersQuery.refetch()]);
      },
    } as const;
  }

  const reminder =
    remindersQuery.data?.reminders.find((candidate) => candidate.kind === "dailyStudy") ?? null;
  const next = plan.days.find((candidate) => candidate.dayNumber === dayNumber + 1) ?? null;
  const quiz = quizQuery.data ?? null;
  const written = day.reflectionPrompts
    .map((prompt) => answers.answerFor(prompt.id).trim())
    .filter((answer) => answer.length > 0);

  return {
    found: true,
    loading: false,
    dayNumber,
    /** The day's own study, named under the day done. */
    dayTitle: day.reading.title,
    /** The sermon it was made from, its row opening About this plan. */
    sermon: {
      title: plan.title,
      channel: plan.sermon.church,
      thumbnailUrl: plan.sermon.thumbnailUrl,
    },
    about: describePlanAbout(plan.about),
    planet,
    passage: {
      reference: day.scripture.reference,
      translation: day.scripture.translation,
      verse: pickKeyVerse(day.scripture.verses),
    },
    /** What was written for the day's reflection, whole — only ever from this phone. */
    wrote: written.length > 0 ? written.join("\n\n") : null,
    quickCheck: quiz?.score
      ? describeDayQuickCheck(quiz, quiz.score, [day.scripture, ...day.supportingScriptures])
      : null,
    upNext: next
      ? {
          title: next.reading.title,
          when: describeUpNext(
            next.progress.scheduledOn,
            today,
            reminder,
            usesTwentyFourHourClock(),
          ),
        }
      : null,
    /** Bible translation, inside the Study: Back returns here. */
    changeTranslation: () => router.push(STUDY_TRANSLATION_HREF),
    done: () => {
      if (plan.status === "completed") {
        router.replace(planCompleteHref(planId));
        return;
      }
      // Back to where the study was started — the plan, when it was opened from
      // there — in one slide down, as iOS returns from a modal.
      session.exit();
    },
  } as const;
}
