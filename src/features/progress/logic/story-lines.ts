/** A word ending a sentence, the space after it, and the next sentence's start: the space is where it's parted. */
const SENTENCE_END = /(\S*[.!?]["”’')]?)\s+(?=["“‘'(]?[A-Z])/g;

/** Words whose full stop never ends a sentence: a saint's or a title's. (The API checks lines the same way.) */
const ABBREVIATION = /^["“‘'(]?(?:st|mt|mr|mrs|ms|dr|jr|sr|vs|cf)\.$/i;

/**
 * A part of the plan's story as the film shows it, a line to a screen: as
 * it's written, one short screen to a line; a story written before lines, a
 * paragraph, parted at its sentences' ends — never after "St." or "Dr.".
 * Empty lines and stray space go. (No look-behind: parted by marking each
 * end with a line break instead.)
 */
/** How older stories opened each day: named by its number now, as the story step is asked for. */
const THIS_DAY = /^This day was about\b/;

/** A day's opening line, named by its number: "Day 3 was about rest." — never "This day". */
export function namedDay(line: string, dayNumber: number): string {
  return line.replace(THIS_DAY, `Day ${String(dayNumber)} was about`);
}

export function storyLines(text: string): string[] {
  const written = text.includes("\n")
    ? text
    : text.replace(SENTENCE_END, (gap, word: string) =>
        ABBREVIATION.test(word) ? gap : `${word}\n`,
      );
  return written
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.length > 0);
}
