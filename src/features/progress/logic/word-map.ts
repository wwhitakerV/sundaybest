import type { ApiWordPassage } from "@/core/api/contracts";
import { BIBLE_BOOKS, OLD_TESTAMENT_BOOKS, bookLineShare } from "@/entities/scripture";

/** A book's line on the map: its height as a share of the tallest, and whether it's been studied. */
export type MapLine = { book: string; share: number; studied: boolean; newTestament: boolean };

/** A book studied, and how many of its passages. */
export type StudiedBook = { book: string; count: number };

/** What the page says before the first passage is finished. */
export const WORD_EMPTY = {
  title: "Nothing read yet",
  message: "Your first passage will appear here.",
} as const;

/**
 * The Bible as 66 lines, Genesis to Revelation: each as tall as its book is
 * long — by the square root of its chapters, so the short ones stay visible —
 * dark where the reader has finished a passage.
 */
export function describeMapLines(studied: ReadonlySet<string>): MapLine[] {
  return BIBLE_BOOKS.map((book, index) => ({
    book: book.name,
    share: bookLineShare(book.chapters),
    studied: studied.has(book.name),
    newTestament: index >= OLD_TESTAMENT_BOOKS,
  }));
}

/** The books studied, in Bible order, each with how many passages. */
export function getStudiedBooks(passages: readonly ApiWordPassage[]): StudiedBook[] {
  return BIBLE_BOOKS.flatMap(({ name }) => {
    const count = passages.filter((passage) => passage.book === name).length;
    return count > 0 ? [{ book: name, count }] : [];
  });
}

/** A book's passages, in chapter and verse order. */
export function getBookPassages(
  passages: readonly ApiWordPassage[],
  book: string,
): ApiWordPassage[] {
  return passages
    .filter((passage) => passage.book === book)
    .sort((a, b) => a.chapter - b.chapter || a.verseStart - b.verseStart);
}

/** The studied book nearest a line on the map — where a tap there lands — or null with none studied. */
export function getNearestStudied(lines: readonly MapLine[], index: number): string | null {
  const studied = lines.flatMap((line, at) =>
    line.studied ? [{ book: line.book, distance: Math.abs(at - index) }] : [],
  );
  return studied.sort((a, b) => a.distance - b.distance)[0]?.book ?? null;
}

/** What The Word is, for the page, in plain words: one line, short enough for the narrowest iPhone. */
export const WORD_DESCRIPTION = "The Bible passages you've studied.";
