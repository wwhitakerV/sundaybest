import { useMemo, useState } from "react";
import { Alert } from "react-native";
import { useRouter } from "expo-router";

import { dayCompleteHref, planCompleteHref } from "@/entities/plan";
import { useModalSession } from "@/hooks/use-modal-session";
import {
  useCompleteQuizAttemptMutation,
  useQuizSessionQuery,
  useRetakeQuizMutation,
  useStartQuizAttemptMutation,
  useSubmitQuizAnswerMutation,
} from "@/core/api/quiz-queries";
import { useCompleteStudyDayMutation } from "@/core/api/study-queries";
import { successFeedback, tapFeedback, warningFeedback } from "@/core/haptics/haptics";
import { describeQuickCheckLaunch } from "../logic/quick-check-launch";
import {
  getQuickCheckAction,
  getQuickCheckPage,
  getResumeIndex,
  type QuickCheckAction,
} from "../logic/quick-check";
import { describeQuizReview, toQuestionViews } from "@/entities/study";
import { stepsLeftToUnlock } from "../logic/study-steps";
import type { QuestionResult, QuickCheckQuestionView, QuizStatus } from "../types";
import { useStudyRoute } from "./use-study-route";

/** Quick Check backed by server-owned attempts, answers, scoring, and day completion. */
export function useQuickCheckSession() {
  const router = useRouter();
  const sessionModal = useModalSession();
  const route = useStudyRoute();
  const { planId, dayNumber, plan, day } = route;
  const summaryDay = plan?.days.find((candidate) => candidate.dayNumber === dayNumber) ?? null;
  const standing = summaryDay?.quickCheck ?? null;
  const quizId = day?.quickCheckId ?? standing?.id ?? "";
  const shouldLoadSession = Boolean(standing && standing.status !== "notStarted" && quizId);
  const sessionQuery = useQuizSessionQuery(quizId, shouldLoadSession);
  const startAttempt = useStartQuizAttemptMutation(quizId);
  const apiSession = sessionQuery.data ?? null;
  const attemptId = apiSession?.attempt.id ?? "";
  const submitAnswer = useSubmitQuizAnswerMutation(quizId, attemptId);
  const completeAttempt = useCompleteQuizAttemptMutation(quizId, attemptId, planId);
  const completeDay = useCompleteStudyDayMutation(planId, dayNumber);
  const retake = useRetakeQuizMutation();
  // A Quick Check taken again after its day was done: finishing it shows its results, not the day's finish.
  const dayDone = summaryDay?.progress.status === "completed";
  // The plan's last day goes straight on to the plan's own finish, its last day played there.
  const finishedHref = (planCompletedAt: string | null) =>
    planCompletedAt ? planCompleteHref(planId) : dayCompleteHref(planId, dayNumber);
  const [selectedChoices, setSelectedChoices] = useState<Record<string, string>>({});
  // Where the reader is, in this attempt. Until they act, it's where the
  // attempt opens (`getResumeIndex`); from then on it's theirs, so a refetch
  // after an answer never moves them.
  const [position, setPosition] = useState<{ attemptId: string; index: number } | null>(null);
  const currentIndex =
    position && position.attemptId === attemptId
      ? position.index
      : apiSession
        ? getResumeIndex(
            apiSession.quiz.questions.map(({ id }) => id),
            apiSession.answers.map(({ questionId }) => questionId),
          )
        : 0;

  // A first Quick Check finished moves on to Day Complete in one movement: until it has, the
  // last question stays, though scoring it has already marked the attempt completed.
  const [movingOn, setMovingOn] = useState(false);
  const status: QuizStatus = movingOn
    ? "inProgress"
    : (apiSession?.attempt.status ?? standing?.status ?? "notStarted");
  // The attempt gone on into this visit. Its launch always shows first: an attempt under way, or
  // one just taken again, opens there — never straight on a question.
  const [launched, setLaunched] = useState<string | null>(null);
  const atLaunch = status === "inProgress" && !movingOn && launched !== attemptId;
  const answeredCount = apiSession?.answers.length ?? 0;
  const questionCount = apiSession?.quiz.questions.length ?? standing?.questionCount ?? 0;
  const questions = useMemo<QuickCheckQuestionView[]>(
    () => toQuestionViews(apiSession),
    [apiSession],
  );
  // Its launch: the day done (or the step left), and what it covers — opened from Plan Detail
  // before the study's done, it shows locked.
  const completedSteps = summaryDay?.progress.completedSteps ?? day?.progress.completedSteps ?? [];
  const launch = describeQuickCheckLaunch({
    dayNumber,
    questionCount,
    breakdown: standing?.breakdown,
    stepsLeft: stepsLeftToUnlock(completedSteps),
    answered: status === "inProgress" ? answeredCount : 0,
  });
  const current = questions.at(currentIndex);
  const currentAnswer = current
    ? (apiSession?.answers.find((answer) => answer.questionId === current.id) ?? null)
    : null;
  const currentResult: QuestionResult = currentAnswer
    ? currentAnswer.correct
      ? "correct"
      : "incorrect"
    : "unanswered";
  const selectedChoiceId = current ? (selectedChoices[current.id] ?? null) : null;
  const score = apiSession?.score ?? null;
  const review = describeQuizReview(questions, apiSession?.answers ?? []);
  const page = getQuickCheckPage({ status, currentIndex, questionCount, atLaunch });
  const busy =
    startAttempt.isPending ||
    submitAnswer.isPending ||
    completeAttempt.isPending ||
    completeDay.isPending ||
    retake.isPending;
  const action = getQuickCheckAction({
    status,
    result: currentResult,
    isLastQuestion: currentIndex === questionCount - 1,
    atLaunch,
    answeredCount,
    // Start waits for the day's study (the API refuses it before then, too), saying what's left.
    locked: launch.status.unlocked ? null : launch.status.text,
  });
  const loading = route.loading || (shouldLoadSession && sessionQuery.isPending);
  const found = Boolean(plan && day && standing && quizId && questionCount > 0);

  async function act(nextAction: QuickCheckAction) {
    if (busy || !nextAction.enabled) return;

    try {
      if (nextAction.kind === "start") {
        tapFeedback();
        const started = await startAttempt.mutateAsync();
        setLaunched(started.attempt.id);
        return;
      }

      // From the launch into the attempt under way, where it was left.
      if (nextAction.kind === "resume") {
        tapFeedback();
        setLaunched(attemptId);
        return;
      }

      if (nextAction.kind === "next") {
        tapFeedback();
        setPosition({ attemptId, index: Math.min(questionCount - 1, currentIndex + 1) });
        return;
      }

      // The last answer in: the Quick Check is scored and the day completed at once — so it counts
      // even if the reader leaves — and the day's finish page shows both.
      if (nextAction.kind === "finish") {
        if (!dayDone) setMovingOn(true);
        await completeAttempt.mutateAsync();
        if (dayDone) {
          // Taken again: its results show here, the day already done.
          successFeedback();
          return;
        }
        const completed = await completeDay.mutateAsync();
        successFeedback();
        router.replace(finishedHref(completed.planCompletedAt));
        return;
      }

      // Done, looking back at a finished Quick Check: back to where it was opened.
      if (dayDone) {
        sessionModal.exit();
        return;
      }
      const completed = await completeDay.mutateAsync();
      successFeedback();
      router.replace(finishedHref(completed.planCompletedAt));
    } catch {
      // It didn't get there: whatever was saved shows, so finishing can be tried again.
      setMovingOn(false);
      Alert.alert(
        "Couldn't update Quick Check",
        "SundayBest couldn't save that answer. Check your connection and try again.",
      );
    }
  }

  /** Takes it again: a fresh attempt, opening on question 1. */
  async function takeAgain() {
    if (busy || !quizId) return;
    tapFeedback();
    try {
      await retake.mutateAsync(quizId);
      setSelectedChoices({});
      // The new attempt opens on its launch, then question 1 (`getResumeIndex`).
      setPosition(null);
      setLaunched(null);
    } catch {
      Alert.alert(
        "Couldn't start it again",
        "SundayBest couldn't reach your data. Check your connection and try again.",
      );
    }
  }

  /** A tap on an answer is the answer: it's checked at once, and the verdict shows. */
  async function answer(choiceId: string) {
    if (!current || currentAnswer || busy || !attemptId) return;
    setPosition({ attemptId, index: currentIndex });
    setSelectedChoices((existing) => ({ ...existing, [current.id]: choiceId }));
    try {
      const checked = await submitAnswer.mutateAsync({ questionId: current.id, choiceId });
      if (checked.correct) successFeedback();
      else warningFeedback();
    } catch {
      setSelectedChoices(({ [current.id]: _unsaved, ...rest }) => rest);
      Alert.alert(
        "Couldn't update Quick Check",
        "SundayBest couldn't save that answer. Check your connection and try again.",
      );
    }
  }

  return {
    found,
    loading,
    error: route.error ?? (shouldLoadSession ? sessionQuery.error : null),
    retry: async () => {
      await route.refetch();
      if (shouldLoadSession) await sessionQuery.refetch();
    },
    dayNumber,
    questionCount,
    launch,
    /** Its launch is showing — before any attempt, or before going on into one under way. */
    atLaunch,
    questions,
    attempt: apiSession?.attempt ?? null,
    status,
    page,
    currentIndex,
    current,
    currentResult,
    selectedChoiceId,
    action,
    answers: apiSession?.answers ?? [],
    review,
    score,
    busy,
    act,
    /** On a finished Quick Check: take it again. */
    takeAgain: () => void takeAgain(),
    pick: (choiceId: string) => void answer(choiceId),
    selectedFor: (questionId: string) => selectedChoices[questionId] ?? null,
    close: () => sessionModal.exit(),
  } as const;
}
