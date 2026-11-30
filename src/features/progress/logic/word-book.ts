import type { ApiWordPassage } from "@/core/api/contracts";
import { BIBLE_BOOKS, OLD_TESTAMENT_BOOKS } from "@/entities/scripture";
import { getBookPassages, type StudiedBook } from "./word-map";

/** A book on The Word's list: its name, and how many of its passages. */
export type WordBookRow = { book: string; detail: string };

/** A Testament's part of The Word's list. */
export type TestamentSection = { testament: string; rows: WordBookRow[] };

/** A passage on its book's page: its reference in capitals, its words, and where it was read. */
export type BookPassage = {
  key: string;
  label: string;
  text: string | null;
  source: { planId: string; dayNumber: number; title: string | null; thumbnailUrl: string | null };
};

const plural = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`;

/** The facts under The Word's picture: "23 BOOKS · 61 PASSAGES" — none before the first. */
export function describeWordCaption(passages: readonly ApiWordPassage[]): string | null {
  if (passages.length === 0) return null;
  const books = new Set(passages.map((passage) => passage.book)).size;
  return `${plural(books, "BOOK", "BOOKS")} · ${plural(passages.length, "PASSAGE", "PASSAGES")}`;
}

/** The books studied, under their Testament, in Bible order — a Testament with none left out. */
export function buildTestamentSections(books: readonly StudiedBook[]): TestamentSection[] {
  const index = (book: string) => BIBLE_BOOKS.findIndex((candidate) => candidate.name === book);
  const row = ({ book, count }: StudiedBook) => ({
    book,
    detail: plural(count, "passage", "passages"),
  });
  const sorted = [...books].sort((a, b) => index(a.book) - index(b.book));
  return [
    {
      testament: "OLD TESTAMENT",
      rows: sorted.filter(({ book }) => index(book) < OLD_TESTAMENT_BOOKS).map(row),
    },
    {
      testament: "NEW TESTAMENT",
      rows: sorted.filter(({ book }) => index(book) >= OLD_TESTAMENT_BOOKS).map(row),
    },
  ].filter((section) => section.rows.length > 0);
}

/**
 * A book's passages for its page, in chapter order: each named in capitals,
 * its words, and the plan and day it was read in — the plan named when it's
 * still among the reader's, else its day alone.
 */
export function buildBookPassages(
  passages: readonly ApiWordPassage[],
  book: string,
  plans: readonly { id: string; title: string; thumbnailUrl: string | null }[],
): BookPassage[] {
  return getBookPassages(passages, book).map((passage) => {
    const plan = plans.find((candidate) => candidate.id === passage.planId);
    return {
      key: `${passage.planId}-${passage.dayNumber}-${passage.reference}`,
      label: passage.reference.toUpperCase(),
      text: passage.text,
      source: {
        planId: passage.planId,
        dayNumber: passage.dayNumber,
        title: plan?.title ?? null,
        thumbnailUrl: plan?.thumbnailUrl ?? null,
      },
    };
  });
}
