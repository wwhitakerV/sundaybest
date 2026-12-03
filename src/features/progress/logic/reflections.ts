import type { ApiMyReflectionPrompt } from "@/core/api/contracts";

/** A line added later to what was written: the day, and its words. */
export type AddedLine = { writtenOn: string; text: string };

/** One written answer to one question in a study, with what's been added to it since. */
export type Reflection = {
  id: string;
  question: string;
  reference: string;
  planId: string;
  planTitle: string;
  /** The plan's sermon's artwork, to know it by. */
  thumbnailUrl: string | null;
  dayNumber: number;
  answer: string;
  /** The day it was written, on this phone's calendar. */
  writtenOn: string;
  lines: AddedLine[];
  /** Everything a search looks through — its question, what was written and added, its passage and plan — lower-cased once. */
  search: string;
};

/** From this many reflections, the list of them all offers search: with one, there's nothing to find. */
export const REFLECTIONS_SEARCH_AT = 2;

/** What the page says before anything is written: what it's for, and how it fills. */
export const WORDS_EMPTY = {
  title: "Nothing written yet",
  message: "What you write in a study is kept here.",
} as const;

/** A moment's day on this phone's calendar: "2026-08-27". */
function toLocalDate(iso: string): string {
  const date = new Date(iso);
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

/**
 * The reader's reflections, oldest first: each answer written on this phone,
 * matched with the question it answers, its passage and study, and the lines
 * added to it since. An answer whose question isn't in their plans any more
 * isn't shown.
 */
export function buildReflections(
  prompts: readonly ApiMyReflectionPrompt[],
  entries: readonly { reflectionId: string; answer: string; answeredAt: string }[],
  lines: Readonly<Record<string, readonly AddedLine[]>>,
): Reflection[] {
  const byId = new Map(prompts.map((prompt) => [prompt.id, prompt]));
  return [...entries]
    .sort((a, b) => a.answeredAt.localeCompare(b.answeredAt))
    .flatMap((entry) => {
      const prompt = byId.get(entry.reflectionId);
      return prompt
        ? [
            {
              id: prompt.id,
              question: prompt.question,
              reference: prompt.reference,
              planId: prompt.planId,
              planTitle: prompt.planTitle,
              thumbnailUrl: prompt.thumbnailUrl,
              dayNumber: prompt.dayNumber,
              answer: entry.answer,
              writtenOn: toLocalDate(entry.answeredAt),
              lines: [...(lines[prompt.id] ?? [])],
              // Each part on a line of its own, so a search never matches across two.
              search: [
                prompt.question,
                entry.answer,
                prompt.reference,
                prompt.planTitle,
                ...(lines[prompt.id] ?? []).map((line) => line.text),
              ]
                .join("\n")
                .toLowerCase(),
            },
          ]
        : [];
    });
}

const at = (date: string) => new Date(`${date}T00:00:00Z`);

/** Its full date: "Thursday, August 27" — with the year when it isn't this one. */
export function describeFullDate(writtenOn: string, today: string): string {
  return at(writtenOn).toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    ...(writtenOn.slice(0, 4) !== today.slice(0, 4) && { year: "numeric" }),
    timeZone: "UTC",
  });
}

/** A reflection's date in a list: "Aug 27" — with the year when it isn't this one. */
export function describeListDate(writtenOn: string, today: string): string {
  return at(writtenOn).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    ...(writtenOn.slice(0, 4) !== today.slice(0, 4) && { year: "numeric" }),
    timeZone: "UTC",
  });
}

/** The reflections a search finds: by their question, what was written, its passage, or its plan. */
export function searchReflections(reflections: readonly Reflection[], words: string): Reflection[] {
  const needle = words.trim().toLowerCase();
  if (needle.length === 0) return [...reflections];
  return reflections.filter((reflection) => reflection.search.includes(needle));
}

/** What Your words is, for the page, in plain words: one line, short enough for the narrowest iPhone. */
export const WORDS_DESCRIPTION = "Your reflections, kept on this phone.";
