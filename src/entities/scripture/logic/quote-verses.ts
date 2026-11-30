/** Scripture held on the page, by book and chapter, its verses numbered. */
export type HeldPassage = {
  book: string;
  chapter: number;
  verses: readonly { number: number; text: string }[];
};

/** "Book C:V" or "Book C:V-V" (a hyphen or a dash), within one chapter. */
const REFERENCE = /^(.+?)\s+(\d+):(\d+)(?:\s*[-–—]\s*(\d+))?$/;

/**
 * The words of `reference` (a verse, or a run of them in one chapter) from
 * Scripture already held (`passages`: the day's passage and its supporting
 * Scriptures), in order — or null when any verse isn't held, or the
 * reference can't be read. Never guessed at, never fetched.
 */
export function quoteVerses(reference: string, passages: readonly HeldPassage[]): string | null {
  const match = REFERENCE.exec(reference.trim());
  if (!match) return null;
  const [, book = "", chapterText = "", startText = "", endText] = match;
  const chapter = Number(chapterText);
  const start = Number(startText);
  const end = endText === undefined ? start : Number(endText);
  if (end < start) return null;
  const passage = passages.find(
    (held) => held.book.toLowerCase() === book.toLowerCase() && held.chapter === chapter,
  );
  if (!passage) return null;
  const words: string[] = [];
  for (let number = start; number <= end; number += 1) {
    const verse = passage.verses.find((held) => held.number === number);
    if (!verse) return null;
    words.push(verse.text.trim());
  }
  return words.join(" ");
}
