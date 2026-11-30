import type { Id } from "@/types/domain";
import type { QuickCheckDot } from "./quick-check-dot";
import { splitVersePrompt } from "./split-verse-prompt";

/** How a question went: answered correctly, missed, or never answered. */
export type QuestionResult = "unanswered" | "correct" | "incorrect";

/** A Quick Check question as reviewed: the fields read here, never its answer key. */
export type ReviewQuestion = {
  id: Id;
  kind: "multipleChoice" | "finishTheVerse";
  source: "sermon" | "scripture";
  prompt: string;
  choices: readonly { id: Id; text: string }[];
  scriptureReference: string | null;
};

/** What the server said of an answer, once given. */
export type ReviewAnswer = {
  questionId: Id;
  choiceId: Id;
  correct: boolean;
  correctChoiceId: Id;
  explanation: string | null;
  scriptureReference: string | null;
};

/** A question's correct choice and why, merged in once it's answered. */
export type ReviewQuestionFeedback = { correctChoiceId: Id | null; explanation: string | null };

/** The line over a question: where it's from, or that it's a verse to finish. */
export function getQuestionKicker(question: Pick<ReviewQuestion, "kind" | "source">): string {
  if (question.kind === "finishTheVerse") return "Finish the verse";
  return question.source === "sermon" ? "From the sermon" : "From Scripture";
}

/** One question as the score page reviews it. */
export type QuizReviewItem = {
  id: Id;
  /** Two digits: "01". */
  number: string;
  kicker: string;
  prompt: string;
  /** A verse to finish, with its right word in the blank — or null for any other question. */
  verse: { before: string; answer: string; after: string } | null;
  result: QuestionResult;
  /** The words answered, if answered. */
  yours: string | null;
  /** Why the right answer is right: the explanation, on its own. */
  why: string | null;
  /** The Scripture the reason rests on, cited apart from it; null when it gives none. */
  source: string | null;
  /** The correct answer, held up as what's true — missed or not; null if it can't be named. */
  truth: string | null;
  /** The words of `source`, quoted, when the page holds them (Day complete); else null. */
  verseText: string | null;
};

/**
 * A finished Quick Check, question by question, for its score page: what
 * was asked, what was answered, the right answer where it was missed, and
 * why — in the quiz's order.
 */
export function describeQuizReview(
  questions: readonly (ReviewQuestion & ReviewQuestionFeedback)[],
  answers: readonly ReviewAnswer[],
): QuizReviewItem[] {
  return questions.map((question, index) => {
    const answer = answers.find((candidate) => candidate.questionId === question.id);
    const textOf = (choiceId: Id | null | undefined) =>
      question.choices.find((choice) => choice.id === choiceId)?.text ?? null;
    const right = textOf(answer?.correctChoiceId ?? question.correctChoiceId);
    const split = question.kind === "finishTheVerse" ? splitVersePrompt(question.prompt) : null;
    const reason = answer?.explanation ?? null;

    return {
      id: question.id,
      number: String(index + 1).padStart(2, "0"),
      kicker: getQuestionKicker(question),
      prompt: question.prompt,
      verse: split && right ? { before: split.before, answer: right, after: split.after } : null,
      result: answer ? (answer.correct ? "correct" : "incorrect") : "unanswered",
      yours: textOf(answer?.choiceId),
      why: reason,
      source: reason ? (answer?.scriptureReference ?? question.scriptureReference ?? null) : null,
      truth: right,
      verseText: null,
    };
  });
}

/**
 * A session's questions as the Quick Check shows them, each with its right
 * answer and why once it's been answered.
 */
export function toQuestionViews<Q extends ReviewQuestion>(
  session: { quiz: { questions: readonly Q[] }; answers: readonly ReviewAnswer[] } | null,
): (Q & ReviewQuestionFeedback)[] {
  if (!session) return [];
  const feedbackByQuestion = new Map(
    session.answers.map((answer) => [answer.questionId, answer] as const),
  );
  return session.quiz.questions.map((question) => {
    const feedback = feedbackByQuestion.get(question.id);
    return {
      ...question,
      correctChoiceId: feedback?.correctChoiceId ?? null,
      explanation: feedback?.explanation ?? null,
    };
  });
}

/** Each question, in order, as the capsule marks it: right, missed, or never answered. */
export function quickCheckDots(items: readonly QuizReviewItem[]): QuickCheckDot[] {
  return items.map((item) => ({
    id: item.id,
    correct: item.result === "correct",
    answered: item.result !== "unanswered",
  }));
}
