import { bookOfReference, type BibleMark } from "@/entities/scripture";
import type { Reflection } from "./reflections";

/** A reflection on Your words' list: its question, what was written, and its day and notes. */
type ReflectionRow = {
  id: string;
  question: string;
  answer: string;
  /** "Day 3 · 2 notes" — or "Day 3", with none. */
  meta: string;
};

/** A plan's part of Your words' list: its name and artwork over its reflections. */
export type ReflectionPlanGroup = {
  planId: string;
  title: string;
  thumbnailUrl: string | null;
  rows: ReflectionRow[];
};

/** Every reflection across the Bible, for its picture: each book in red, once for each written there. */
export function reflectionMarks(
  reflections: readonly Reflection[],
): ReadonlyMap<string, readonly BibleMark[]> {
  const counts = new Map<string, number>();
  for (const reflection of reflections) {
    const book = bookOfReference(reflection.reference);
    if (book !== null) counts.set(book, (counts.get(book) ?? 0) + 1);
  }
  return new Map(
    [...counts].map(([book, weight]) => [book, [{ tone: "accent" as const, weight }]]),
  );
}

/** The facts under its picture: how many, and where they're kept — none before any. */
export function describeWordsCaption(count: number): string | null {
  if (count === 0) return null;
  return `${count} ${count === 1 ? "reflection" : "reflections"} · on this phone`;
}

/**
 * The list: each plan written in, the one written in most lately first, its
 * reflections by day — 1, 2, 3 — each its question, day and date.
 */
export function buildReflectionSections(reflections: readonly Reflection[]): ReflectionPlanGroup[] {
  const plans = new Map<
    string,
    { section: ReflectionPlanGroup; latest: string; all: Reflection[] }
  >();
  for (const reflection of reflections) {
    const plan = plans.get(reflection.planId) ?? {
      section: {
        planId: reflection.planId,
        title: reflection.planTitle,
        thumbnailUrl: reflection.thumbnailUrl,
        rows: [],
      },
      latest: "",
      all: [],
    };
    plan.all.push(reflection);
    if (reflection.writtenOn > plan.latest) plan.latest = reflection.writtenOn;
    plans.set(reflection.planId, plan);
  }
  return [...plans.values()]
    .sort((a, b) => b.latest.localeCompare(a.latest))
    .map(({ section, all }) => ({
      ...section,
      rows: [...all]
        .sort((a, b) => a.dayNumber - b.dayNumber || a.writtenOn.localeCompare(b.writtenOn))
        .map((reflection) => ({
          id: reflection.id,
          question: reflection.question,
          answer: reflection.answer,
          meta: [`Day ${reflection.dayNumber}`, describeNotes(reflection.lines.length)]
            .filter((part) => part !== null)
            .join(" · "),
        })),
    }));
}

/** How many notes have been added to a reflection: "2 notes" — none, nothing said. */
function describeNotes(count: number): string | null {
  if (count === 0) return null;
  return count === 1 ? "1 note" : `${count} notes`;
}

/** A reflection's label on its page: "DAY 3 · ROMANS 5:1–5". */
export function describeReflectionHead(reflection: Reflection): string {
  return `DAY ${reflection.dayNumber} · ${reflection.reference.toUpperCase()}`;
}
