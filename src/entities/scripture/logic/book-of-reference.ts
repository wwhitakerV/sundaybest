import { BIBLE_BOOKS } from "./bible-books";

/** Names a book goes by besides its own: a Psalm, the Song by its other title. */
const ALSO_CALLED: Readonly<Record<string, string>> = {
  psalm: "Psalms",
  "song of songs": "Song of Solomon",
};

/** Every name a reference may start with, longest first — so "1 Peter" is found before "Peter". */
const NAMES = [
  ...BIBLE_BOOKS.map((book) => [book.name.toLowerCase(), book.name] as const),
  ...Object.entries(ALSO_CALLED),
].sort((a, b) => b[0].length - a[0].length);

/** The book a reference is in ("1 Peter 1:3–9" → "1 Peter") — or null, if it names none. */
export function bookOfReference(reference: string): string | null {
  const said = reference.trim().toLowerCase();
  const found = NAMES.find(
    ([name]) => said === name || (said.startsWith(name) && /^\s+\d/.test(said.slice(name.length))),
  );
  return found?.[1] ?? null;
}
