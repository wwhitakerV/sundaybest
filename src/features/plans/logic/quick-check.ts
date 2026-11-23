import type { Id } from "@/types/domain";
import type { QuestionResult, QuickCheckQuestionView, QuizStatus } from "../types";

/**
 * How a choice looks:
 * - `idle` — not picked; `selected` — picked, not yet checked.
 * - once the question's checked: `correct` (the right answer, picked or
 *   not), `incorrect` (a wrong pick), or `faded` (every other choice).
 */
export type ChoiceLook = "idle" | "selected" | "correct" | "incorrect" | "faded";

/**
 * How one choice shows, from the question's state. Unanswered questions never
 * have an answer key on the device; the server reveals the correct choice only
 * after an answer has been submitted.
 */
export function getChoiceLook(input: {
  choiceId: Id;
  selectedChoiceId: Id | null;
  answeredChoiceId: Id | null;
  correctChoiceId: Id | null;
}): ChoiceLook {
  const { choiceId, selectedChoiceId, answeredChoiceId, correctChoiceId } = input;
  if (answeredChoiceId === null) return choiceId === selectedChoiceId ? "selected" : "idle";
  if (correctChoiceId !== null && choiceId === correctChoiceId) return "correct";
  return choiceId === answeredChoiceId ? "incorrect" : "faded";
}

/** What the Quick Check's one button does now. */
export type QuickCheckAction = {
  kind: "start" | "resume" | "next" | "finish" | "done";
  label: string;
  testID: string;
  enabled: boolean;
};

/**
 * The button for where the user is: start a quiz not taken; at the launch of
 * an attempt under way (or one just taken again), go on into it; on a question,
 * move on — to the next, or to the score after the last — once it's answered
 * (a tap on an answer checks it, so there's no separate check); and Done on
 * the score.
 */
export function getQuickCheckAction(input: {
  status: QuizStatus;
  result: QuestionResult;
  isLastQuestion: boolean;
  /** Its launch is showing: an attempt under way opens there first, never straight on a question. */
  atLaunch?: boolean;
  /** How many of the attempt's questions are answered. */
  answeredCount?: number;
  /** Why it can't start yet ("Finish Pray to unlock"): Start disabled, saying so. */
  locked?: string | null;
}): QuickCheckAction {
  const { status, result, isLastQuestion, atLaunch = false, answeredCount = 0, locked } = input;
  if (status === "notStarted" && locked) {
    return { kind: "start", label: locked, testID: "quick-check-start-button", enabled: false };
  }
  if (status === "inProgress" && atLaunch) {
    return {
      kind: "resume",
      label: answeredCount > 0 ? "Continue Quick Check" : "Start Quick Check",
      testID: "quick-check-start-button",
      enabled: true,
    };
  }
  if (status === "notStarted") {
    return {
      kind: "start",
      label: "Start Quick Check",
      testID: "quick-check-start-button",
      enabled: true,
    };
  }
  if (status === "completed") {
    return { kind: "done", label: "Done", testID: "quick-check-done-button", enabled: true };
  }
  const enabled = result !== "unanswered";
  return isLastQuestion
    ? { kind: "finish", label: "Finish", testID: "quick-check-finish-button", enabled }
    : { kind: "next", label: "Next question", testID: "quick-check-next-button", enabled };
}

/**
 * Where an attempt opens: its first unanswered question, in the quiz's order
 * (the order the server takes answers in) — or its last, once all are
 * answered. Only for opening one; after that the reader moves through it.
 */
export function getResumeIndex(questionIds: readonly Id[], answeredIds: readonly Id[]): number {
  const answered = new Set(answeredIds);
  const next = questionIds.findIndex((id) => !answered.has(id));
  return next === -1 ? Math.max(0, questionIds.length - 1) : next;
}

/** The line over a question: where it's from, or that it's a verse to finish. */
export function getQuestionKicker(
  question: Pick<QuickCheckQuestionView, "kind" | "source">,
): string {
  if (question.kind === "finishTheVerse") return "Finish the verse";
  return question.source === "sermon" ? "From the sermon" : "From Scripture";
}

/** A prompt's blank: three or more underscores. */
const BLANK = /_{3,}/;
/**
 * The blank as drawn before a word fills it: a line of underscores. Never
 * spaces — iOS draws no underline under spaces at the end of a line, so a
 * blank of spaces vanished wherever the verse wrapped at it.
 */
const BLANK_LINE = "________";
const INSTRUCTION = /^\s*finish the verse:\s*/i;
const QUOTES = /^[“"]|[”"]$/g;

/**
 * A finish-the-verse prompt as the verse either side of its blank, without
 * the "Finish the verse:" instruction or the quote marks round it — or null
 * for a prompt with no blank.
 */
export function splitVersePrompt(prompt: string): { before: string; after: string } | null {
  const verse = prompt.replace(INSTRUCTION, "").trim().replace(QUOTES, "");
  const blank = BLANK.exec(verse);
  if (!blank) return null;
  return { before: verse.slice(0, blank.index), after: verse.slice(blank.index + blank[0].length) };
}

/** What a verse's blank shows: the word picked for it, or the blank line until there is one. */
export function verseBlank(filled: string | null): string {
  return filled ?? BLANK_LINE;
}

/** The score's headline: celebrating all right, encouraging most, inviting another look otherwise. */
export function getScoreHeadline({ correct, total }: { correct: number; total: number }): string {
  if (total > 0 && correct === total) return "You know this one";
  return correct * 2 >= total && correct > 0 ? "Nearly there" : "Worth another look";
}

/**
 * What a screen reader says for a choice: its letter and words, then — once
 * the question's checked — whether it was the user's answer and whether
 * it's right.
 */
export function describeChoice(
  choice: { label: string; text: string },
  look: ChoiceLook,
  picked: boolean,
): string {
  const base = `${choice.label}. ${choice.text}.`;
  if (look === "correct") return `${base} ${picked ? "Your answer, right." : "The right answer."}`;
  if (look === "incorrect") return `${base} Your answer, not right.`;
  return base;
}

/**
 * A running page number used only for the calm question-to-question body
 * transition: 0 is the intro, 1..N are questions, and N+1 is the score.
 */
export function getQuickCheckPage(input: {
  status: QuizStatus;
  currentIndex: number;
  questionCount: number;
  /** Its launch is showing (an attempt under way, not yet opened this visit). */
  atLaunch?: boolean;
}): number {
  const { status, currentIndex, questionCount, atLaunch = false } = input;
  if (status === "notStarted" || atLaunch) return 0;
  return status === "completed" ? questionCount + 1 : Math.max(0, currentIndex) + 1;
}
