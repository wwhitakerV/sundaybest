import { quoteVerses, type HeldPassage } from "@/entities/scripture";
import {
  describeQuizReview,
  quickCheckDots,
  toQuestionViews,
  type ReviewAnswer,
  type ReviewQuestion,
} from "./quiz-review";

/** The day's Quick Check's section head: its name alone, its score under it. */
const QUICK_CHECK_HEAD = "QUICK CHECK";

/** A finished Quick Check's score in words: "2 correct · 7 missed". */
export function describeQuickCheckScore(correct: number, total: number): string {
  return `${correct} correct · ${total - correct} missed`;
}

/** A finished Quick Check as its section shows it: its head, score, capsule and every question. */
export type DayQuickCheck = ReturnType<typeof describeDayQuickCheck>;

/**
 * The day's finished Quick Check, as its section shows it: its name, score,
 * capsule and every question, in order, each reason's verse quoted from the
 * day's Scripture (`passages`) when it's there.
 */
export function describeDayQuickCheck(
  quiz: { quiz: { questions: readonly ReviewQuestion[] }; answers: readonly ReviewAnswer[] },
  score: { correct: number; total: number },
  passages: readonly HeldPassage[],
) {
  // Each reason's verse quoted from the day's own Scripture, when it holds it.
  const review = describeQuizReview(toQuestionViews(quiz), quiz.answers).map((item) => ({
    ...item,
    verseText: item.source === null ? null : quoteVerses(item.source, passages),
  }));
  return {
    head: QUICK_CHECK_HEAD,
    score: describeQuickCheckScore(score.correct, score.total),
    dots: quickCheckDots(review),
    review,
  };
}
