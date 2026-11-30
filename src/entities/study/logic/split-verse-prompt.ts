/** A prompt's blank: three or more underscores. */
const BLANK = /_{3,}/;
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
