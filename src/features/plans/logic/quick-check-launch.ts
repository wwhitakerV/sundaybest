import type { ApiQuickCheckBreakdown } from "@/core/api/contracts";
import { toChapterReference } from "@/utils/text/toChapterReference";
import { toNumberWord } from "@/utils/text/toNumberWord";

/** About how long a question takes, read and answered. */
const SECONDS_PER_QUESTION = 15;

/** What the Quick Check's launch says: where the day stands, what it is, and what it covers. */
export type QuickCheckLaunch = {
  /** "Day 1 complete" once the study's done; otherwise what's left before it unlocks. */
  status: { unlocked: boolean; text: string };
  /** Its questions and minutes, in words: "Ten questions.", "Three minutes." */
  title: readonly [string, string];
  /** How many come from the sermon and from Scripture — a source none comes from left out. */
  stats: readonly { key: "sermon" | "scripture"; value: string; label: string }[];
  /** Its facts, as labelled rows (`describeLaunchFacts`). */
  facts: readonly LaunchFact[];
};

/** One of the launch's labelled rows. */
type LaunchFact = {
  key: "progress" | "passages" | "format" | "answers";
  label: string;
  value: string;
};

/**
 * The launch's facts, as labelled rows, in order: how far an attempt under
 * way has got ("4 of 10 answered"), the passages it draws on (by chapter,
 * each once), its format in words ("Multiple choice · finish-the-verse"), and that
 * every answer's explained. A fact it can't tell is left out.
 */
function describeLaunchFacts(
  questionCount: number,
  breakdown: ApiQuickCheckBreakdown | null | undefined,
  answered: number,
): LaunchFact[] {
  const chapters = [...new Set((breakdown?.scriptureReferences ?? []).map(toChapterReference))];
  const verses = breakdown?.finishTheVerse ?? 0;
  // In words alone: the large numbers above are the page's one count.
  const format = [
    questionCount - verses > 0 ? "Multiple choice" : null,
    verses > 0 ? (questionCount - verses > 0 ? "finish-the-verse" : "Finish-the-verse") : null,
  ].filter((part): part is string => part !== null);
  const facts: (LaunchFact | null)[] = [
    answered > 0
      ? { key: "progress", label: "Progress", value: `${answered} of ${questionCount} answered` }
      : null,
    chapters.length > 0
      ? { key: "passages", label: "Passages", value: chapters.join(" · ") }
      : null,
    breakdown ? { key: "format", label: "Format", value: format.join(" · ") } : null,
    { key: "answers", label: "Answers", value: "Right & wrong. Explanations for both." },
  ];
  return facts.filter((fact): fact is LaunchFact => fact !== null);
}

function plural(count: number, one: string, many: string): string {
  return `${toNumberWord(count)} ${count === 1 ? one : many}.`;
}

/**
 * The Quick Check's launch, as facts: the day done (or the step left before
 * it unlocks), its questions and minutes, where its questions come from, the
 * passages they cite, and how it runs — never a question's wording. A
 * standing that doesn't say what it covers (`breakdown` absent) shows no
 * counts or passages.
 */
export function describeQuickCheckLaunch({
  dayNumber,
  questionCount,
  breakdown,
  stepsLeft,
  answered = 0,
}: {
  dayNumber: number;
  questionCount: number;
  breakdown: ApiQuickCheckBreakdown | null | undefined;
  /** The day's study steps not done yet, by name, in order. */
  stepsLeft: readonly string[];
  /** How many of an attempt under way's questions are answered. */
  answered?: number;
}): QuickCheckLaunch {
  const minutes = Math.max(1, Math.round((questionCount * SECONDS_PER_QUESTION) / 60));
  const [onlyLeft] = stepsLeft;
  const status =
    stepsLeft.length === 0
      ? { unlocked: true, text: `Day ${dayNumber} complete` }
      : {
          unlocked: false,
          text:
            stepsLeft.length === 1 && onlyLeft
              ? `Finish ${onlyLeft} to unlock`
              : "Finish today's study to unlock",
        };
  const stats = breakdown
    ? [
        { key: "sermon" as const, value: String(breakdown.sermon), label: "From the sermon" },
        { key: "scripture" as const, value: String(breakdown.scripture), label: "From Scripture" },
      ].filter(({ value }) => value !== "0")
    : [];

  return {
    status,
    title: [plural(questionCount, "question", "questions"), plural(minutes, "minute", "minutes")],
    stats,
    facts: describeLaunchFacts(questionCount, breakdown, answered),
  };
}
