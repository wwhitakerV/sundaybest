/**
 * The format every interactive day is held to: only what the prompt asks for.
 * Each feedback has at least one paragraph and no more than its store holds, one question per question, and the
 * lines the screens are built around. Wording and length are the writer's.
 */
export const SHAPE = {
  paragraphs: {
    see: { least: 1, most: 4 },
    hear: { least: 1, most: 5 },
    understand: { least: 1, most: 4 },
    speak: { least: 1, most: 4 },
    examine: { least: 1, most: 4 },
  },
} as const;

/** What's wrong with a question, or null: it's one question. */
export function questionProblem(text: string): string | null {
  const question = text.trim();
  const marks = (question.match(/\?/g) ?? []).length;
  if (marks === 0 || !question.endsWith("?")) return "isn't a question";
  return marks > 1 ? "asks more than one question" : null;
}

/** What's wrong with a feedback's paragraphs, or null: the right number of them. */
export function paragraphsProblem(paragraphs: readonly string[], shape: { least: number; most: number }): string | null {
  const kept = paragraphs.map((paragraph) => paragraph.trim()).filter(Boolean);
  return kept.length < shape.least || kept.length > shape.most ? `needs ${shape.least} to ${shape.most} paragraphs` : null;
}

const FIRST_PERSON = /\b(?:I|I'm|I've|I'd|I'll|my|me|myself)\b/i;

/** What's wrong with an option's line, or null: it's in the first person. */
export function firstPersonProblem(text: string): string | null {
  return FIRST_PERSON.test(text.trim()) ? null : "isn't in the reader's own voice";
}

/** What's wrong with an Examine position's line, or null: it starts with "I". */
export function positionLineProblem(text: string): string | null {
  return /^I(?:\b|['’])/.test(text.trim()) ? null : "doesn't start with \"I\"";
}

/** Words an action never starts with: a pronoun, an article, or a condition, so what's left starts with a verb. */
const NOT_VERBS = new Set(["i", "you", "your", "my", "the", "a", "an", "this", "that", "it", "we", "they", "he", "she", "there", "someone", "something", "one", "if", "when"]);

/** What's wrong with a Do action, or null: it starts with a verb. */
export function actionProblem(text: string): string | null {
  const first = text.trim().split(/\s+/)[0]?.toLowerCase().replace(/[^a-z']/g, "") ?? "";
  return !first || NOT_VERBS.has(first) ? "doesn't start with a verb" : null;
}
