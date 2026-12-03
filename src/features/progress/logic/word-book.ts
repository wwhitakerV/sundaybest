import type { ApiWordPassage } from "@/core/api/contracts";
import { BIBLE_BOOKS, OLD_TESTAMENT_BOOKS } from "@/entities/scripture";
import { getBookPassages } from "./word-map";

/** A book on The Word's list: its name with how many passages beside it, its latest one's words and reference. */
type WordBookRow = { book: string; count: string; body: string | null; meta: string };

/** A Testament's part of The Word's list. */
export type TestamentGroup = { testament: string; rows: WordBookRow[] };

/** A passage on its book's page: its day and reference as its label, its words, its day to open. */
export type BookPassage = {
  key: string;
  label: string;
  text: string | null;
  planId: string;
  dayNumber: number;
};

/** A plan's part of a book's page: its name and artwork over the passages read in it. */
export type BookGroup = {
  key: string;
  title: string;
  thumbnailUrl: string | null;
  passages: BookPassage[];
};

/** What a plan no longer among the reader's is called on a book's page. */
export const EARLIER_PLAN = "AN EARLIER PLAN";

const plural = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`;
const newestFirst = (a: ApiWordPassage, b: ApiWordPassage) =>
  b.completedAt.localeCompare(a.completedAt);

/** The facts under The Word's picture: "23 books · 61 passages" — none before the first. */
export function describeWordCaption(passages: readonly ApiWordPassage[]): string | null {
  if (passages.length === 0) return null;
  const books = new Set(passages.map((passage) => passage.book)).size;
  return `${plural(books, "book", "books")} · ${plural(passages.length, "passage", "passages")}`;
}

/**
 * The books read, under their Testament, in Bible order — each with how
 * many passages beside its name, its latest passage's words, and that
 * passage's reference under them. A Testament with none is left out.
 */
export function buildTestamentSections(passages: readonly ApiWordPassage[]): TestamentGroup[] {
  const rows = BIBLE_BOOKS.flatMap(({ name }, index) => {
    const read = passages.filter((passage) => passage.book === name);
    const latest = [...read].sort(newestFirst)[0];
    if (!latest) return [];
    return [
      {
        index,
        row: {
          book: name,
          count: plural(read.length, "passage", "passages"),
          body: latest.text,
          // Credited under its words, as a quote is.
          meta: latest.reference,
        },
      },
    ];
  });
  return [
    {
      testament: "OLD TESTAMENT",
      rows: rows.filter(({ index }) => index < OLD_TESTAMENT_BOOKS).map(({ row }) => row),
    },
    {
      testament: "NEW TESTAMENT",
      rows: rows.filter(({ index }) => index >= OLD_TESTAMENT_BOOKS).map(({ row }) => row),
    },
  ].filter((section) => section.rows.length > 0);
}

/**
 * A book's page: its passages under the plan each was read in — the plan read
 * in most lately first, a plan no longer listed as an earlier one — each plan's
 * by day, each labelled with its day and reference.
 */
export function buildBookGroups(
  passages: readonly ApiWordPassage[],
  book: string,
  plans: readonly { id: string; title: string; thumbnailUrl: string | null }[],
): BookGroup[] {
  const groups = new Map<string, { group: BookGroup; latest: string }>();
  for (const passage of getBookPassages(passages, book)) {
    const plan = plans.find((candidate) => candidate.id === passage.planId);
    const key = plan?.id ?? "earlier";
    const entry = groups.get(key) ?? {
      group: {
        key,
        title: plan?.title ?? EARLIER_PLAN,
        thumbnailUrl: plan?.thumbnailUrl ?? null,
        passages: [],
      },
      latest: "",
    };
    entry.group.passages.push({
      key: `${passage.planId}-${passage.dayNumber}-${passage.reference}`,
      label: `DAY ${passage.dayNumber} · ${passage.reference.toUpperCase()}`,
      text: passage.text,
      planId: passage.planId,
      dayNumber: passage.dayNumber,
    });
    if (passage.completedAt > entry.latest) entry.latest = passage.completedAt;
    groups.set(key, entry);
  }
  return [...groups.values()]
    .sort((a, b) => b.latest.localeCompare(a.latest))
    .map(({ group }) => ({
      ...group,
      passages: [...group.passages].sort((a, b) => a.dayNumber - b.dayNumber),
    }));
}
