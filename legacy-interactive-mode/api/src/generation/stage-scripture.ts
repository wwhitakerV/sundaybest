import type { BibleProvider } from "../providers/bible-provider.js";
import type { OutlineDay } from "./stages/outline.js";
import { containsExcerpt } from "./transcript.js";

/** The most verses a stage shows. */
export const STAGE_VERSES = 3;

type Translation = "BSB" | "KJV";
type Verse = { number: number; text: string };

/** One of a day's passages with its text: only these may appear on its stages. */
export interface DayPassage {
  reference: string;
  BSB: readonly Verse[];
  KJV: readonly Verse[];
}

/** The most of a day's passages its stages choose from, so its prompt stays small. */
const PASSAGES_OFFERED = 6;
/** The Bible's longest chapter, and how many missing verses in a row mean a chapter has ended: one can be omitted from a translation. */
const CHAPTER = { mostVerses: 176, endsAfterMissing: 3 };

/** A passage's verses in a translation. The Bible is read by verse range, so a chapter named whole is read verse by verse. */
async function versesOf(reference: string, translation: Translation, bible: BibleProvider): Promise<Verse[]> {
  if (parsed(reference)) return (await bible.getPassage({ reference, translation })).verses;
  const verses: Verse[] = [];
  let missing = 0;
  for (let number = 1; number <= CHAPTER.mostVerses && missing < CHAPTER.endsAfterMissing; number++) {
    try {
      verses.push(...(await bible.getPassage({ reference: `${reference}:${number}`, translation })).verses);
      missing = 0;
    } catch {
      missing += 1;
    }
  }
  return verses;
}

/** The day's own passage, then the others the sermon names in its part. One that doesn't read in both translations is left out. */
export async function dayPassages(day: OutlineDay, bible: BibleProvider): Promise<DayPassage[]> {
  const references = [day.scripture.reference, ...day.alsoReferenced.map((passage) => passage.reference)].slice(0, PASSAGES_OFFERED);
  const read = await Promise.all(references.map(async (reference) => {
    try {
      const [BSB, KJV] = await Promise.all((["BSB", "KJV"] as const).map((translation) => versesOf(reference, translation, bible)));
      return BSB!.length > 0 && KJV!.length > 0 ? [{ reference, BSB: BSB!, KJV: KJV! }] : [];
    } catch {
      return [];
    }
  }));
  return read.flat();
}

const chapterOf = (reference: string) => reference.replace(/:.*$/, "").trim();
const sameChapter = (a: string, b: string) => {
  const plain = (name: string) => name.toLowerCase().replace(/^psalms\b/, "psalm").replace(/\s+/g, " ");
  return plain(a) === plain(b);
};
const range = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, offset) => from + offset);
const written = (chapter: string, from: number, to: number) => `${chapter}:${from}${to === from ? "" : `-${to}`}`;

/** Which chapter and verses a written reference means. */
function parsed(reference: string): { chapter: string; from: number; to: number } | null {
  const match = /^(.+?\d+)\s*:\s*(\d+)(?:\s*[-–]\s*(\d+))?$/.exec(reference.trim());
  if (!match) return null;
  const from = Number(match[2]);
  return { chapter: match[1]!, from, to: Number(match[3] ?? from) };
}

/** A stage's verse in canonical form, or why it can't be used: only one to three verses of the day's own passages, reading in both translations. */
export function placeVerse(reference: string, passages: readonly DayPassage[]): { reference?: string; problem?: string } {
  const verse = parsed(reference);
  if (!verse || verse.to < verse.from) return { problem: `"${reference}" must give a chapter and verse, like John 3:16` };
  const count = verse.to - verse.from + 1;
  if (count > STAGE_VERSES) return { problem: `${reference} is ${count} verses; at most ${STAGE_VERSES}` };
  const passage = passages.find((one) => sameChapter(chapterOf(one.reference), verse.chapter)
    && range(verse.from, verse.to).every((number) => one.BSB.some((v) => v.number === number) && one.KJV.some((v) => v.number === number)));
  if (!passage) return { problem: `${reference} isn't in this day's passages` };
  return { reference: written(chapterOf(passage.reference), verse.from, verse.to) };
}

/**
 * A range in the day's passages that runs past three verses, cut to the three
 * that hold the most of the stage's phrases (the earliest, on a tie), or null
 * when the range is short enough or isn't in the day's passages.
 */
export function narrowVerse(reference: string, passages: readonly DayPassage[], phrases: readonly string[]): { reference: string; count: number } | null {
  const verse = parsed(reference);
  if (!verse || verse.to - verse.from + 1 <= STAGE_VERSES) return null;
  const passage = passages.find((one) => sameChapter(chapterOf(one.reference), verse.chapter)
    && range(verse.from, verse.to).every((number) => one.BSB.some((v) => v.number === number) && one.KJV.some((v) => v.number === number)));
  if (!passage) return null;
  const textOf = (from: number, translation: Translation) =>
    passage[translation].filter((one) => one.number >= from && one.number < from + STAGE_VERSES).map((one) => one.text).join(" ");
  const held = (from: number) => phrases.filter((phrase) => containsExcerpt(textOf(from, "BSB"), phrase) || containsExcerpt(textOf(from, "KJV"), phrase)).length;
  const starts = range(verse.from, verse.to - STAGE_VERSES + 1);
  const best = starts.reduce((chosen, from) => (held(from) > held(chosen) ? from : chosen), starts[0]!);
  return { reference: written(chapterOf(passage.reference), best, best + STAGE_VERSES - 1), count: verse.to - verse.from + 1 };
}

/** What a stage shows when no verse it chose can stand: the start of the day's own passage. */
export function fallbackVerse(passages: readonly DayPassage[]): string | null {
  const main = passages[0];
  if (!main) return null;
  const shared = main.BSB.map((verse) => verse.number).filter((number) => main.KJV.some((verse) => verse.number === number)).slice(0, STAGE_VERSES);
  if (shared.length === 0) return null;
  return written(chapterOf(main.reference), shared[0]!, shared.at(-1)!);
}

/** The words a verse rests on, kept only when they're in it word for word: a phrase made up or misremembered is dropped, and the whole verse stands. */
export function stagePhrase(phrase: string | null, reference: string, passages: readonly DayPassage[], translation: Translation): string | null {
  const verse = parsed(reference);
  if (!phrase || !verse) return null;
  const passage = passages.find((one) => sameChapter(chapterOf(one.reference), verse.chapter));
  if (!passage) return null;
  const text = passage[translation].filter((one) => one.number >= verse.from && one.number <= verse.to).map((one) => one.text).join(" ");
  return containsExcerpt(text, phrase) ? phrase : null;
}

/** A placed verse's words in one translation, read from the day's passages, or null when they don't hold it. */
export function verseText(reference: string, passages: readonly DayPassage[], translation: Translation): string | null {
  const verse = parsed(reference);
  if (!verse) return null;
  const passage = passages.find((one) => sameChapter(chapterOf(one.reference), verse.chapter));
  const words = passage?.[translation].filter((one) => one.number >= verse.from && one.number <= verse.to).map((one) => one.text) ?? [];
  return words.length > 0 ? words.join(" ") : null;
}
