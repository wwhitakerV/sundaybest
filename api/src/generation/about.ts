import type { GeneratedAbout, GeneratedCitation } from "./schema.js";
import type { ScriptureCitation, ScriptureRange } from "./scripture.js";

/** A day as About needs it: its own passage, and the other passages it reads. */
interface DayPassages {
  scripture: ScriptureRange & { reference: string };
  alsoReferenced: readonly ScriptureCitation[];
}

/**
 * About This Plan, its Scriptures referenced taken from the days — each day's
 * own passage, then the others it reads, in day order, each once — so the
 * list is exactly the Scripture the plan reads: it can never leave one out,
 * nor list one no day reads.
 */
export function mapAbout(
  raw: { overview: readonly string[]; keyTakeaways: readonly string[] },
  days: readonly DayPassages[],
): GeneratedAbout {
  return withDayScriptures({
    overview: raw.overview.map((paragraph) => paragraph.trim()),
    keyTakeaways: raw.keyTakeaways.map((takeaway) => takeaway.trim()),
    scripturesReferenced: [],
  }, days);
}

/** About This Plan with its Scriptures referenced set to exactly the days' passages. */
export function withDayScriptures(about: GeneratedAbout, days: readonly DayPassages[]): GeneratedAbout {
  const citations = new Map<string, GeneratedCitation>();
  for (const day of days) {
    for (const passage of [day.scripture, ...day.alsoReferenced]) {
      if (!citations.has(passage.reference)) {
        citations.set(passage.reference, {
          book: passage.book,
          chapter: passage.chapter,
          verseStart: passage.verseStart,
          verseEnd: passage.verseEnd,
          reference: passage.reference,
        });
      }
    }
  }
  return { ...about, scripturesReferenced: [...citations.values()] };
}
