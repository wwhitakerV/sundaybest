import { createBibleStore } from "../../bible/bible-store.js";
import type { BibleReference } from "../../bible/types.js";
import { AppError } from "../../http/errors.js";
import { quoteProblem, type SermonWords } from "../sermon-quotes.js";
import { CARRY_OPTIONS, GIVEAWAY_WORDS, LINE_MAX, LINE_MIN_WORDS, planStoryOutputSchema, STORY_LENGTHS, STORY_LINES } from "./prompt.js";

/** A finished plan as its story is written from it: what the reader read, day by day. */
export interface StoryPlan {
  title: string;
  about: { overview: readonly string[]; keyTakeaways: readonly string[] } | null;
  days: readonly {
    dayNumber: number;
    title: string;
    summary: string | null;
    /** The day's Read, as one text. */
    reading: string;
    /** Its passages, as references ("Psalm 23:1-6"). */
    passages: readonly string[];
  }[];
}

/** What the reader is asked at the end, and what they're offered to carry, each with an id their picks keep. */
export interface StoryCarry {
  question: string;
  options: { id: string; day: number; text: string }[];
}

/** A story checked: each day's lines, the big idea's and the close's (one to a line, joined with "\n"), the anchor's reference, the question. */
interface StoryDraft {
  days: { day: number; line: string }[];
  bigIdea: string;
  anchorReference: string;
  closing: string;
  carry: StoryCarry;
}

/** The most verses an anchor may hold: read whole in a moment of the film. */
const ANCHOR_VERSES = 3;

let bible: ReturnType<typeof createBibleStore> | null = null;

/** A reference as the Bible knows it, or null when it isn't one. */
function parsed(reference: string): BibleReference | null {
  bible ??= createBibleStore();
  try {
    return bible.parseReference(reference, "BSB");
  } catch {
    return null;
  }
}

/** Whether `inner` lies wholly inside `outer`: the same book and chapter, its verses within. */
function within(inner: BibleReference, outer: BibleReference): boolean {
  return inner.bookId === outer.bookId && inner.chapter === outer.chapter
    && inner.verseStart >= outer.verseStart && inner.verseEnd <= outer.verseEnd;
}

function rejected(reason: string): never {
  throw new AppError("INTERNAL", reason);
}

/** The first give-away word a text uses, or null: words that make a story read as a summary. */
function giveaway(text: string): string | null {
  const lower = text.toLowerCase().replace(/[‘’]/g, "'");
  return GIVEAWAY_WORDS.find((word) => new RegExp(`\\b${word}\\b`).test(lower)) ?? null;
}

/** A word ending a sentence, and the start of another after it. (The app parts older stories the same way: `storyLines`.) */
const SENTENCE_BREAK = /(\S*[.!?]["”’')]?)\s+["“‘'(]?[A-Z]/g;

/** Words whose full stop never ends a sentence: a saint's or a title's. */
const ABBREVIATION = /^["“‘'(]?(?:st|mt|mr|mrs|ms|dr|jr|sr|vs|cf)\.$/i;

/** Whether a line holds a second sentence: a sentence's end, then a capital, never after "St." or "Dr.". */
function breaksSentence(line: string): boolean {
  return [...line.matchAll(SENTENCE_BREAK)].some(([, word]) => !ABBREVIATION.test(word ?? ""));
}

/**
 * A part's lines, checked — as many as it's told in (`bounds`), each short
 * enough for a glance, never a fragment, never two sentences in one line, no
 * break inside it, no ellipses; a sentence may carry on to the next line,
 * but the last line finishes it — and joined one to a line. The most lines
 * at their longest always fit the plan's contract (a test holds it to that).
 */
function checkLines(name: string, raw: readonly string[], bounds: { min: number; max: number }): string {
  const lines = raw.map((line) => line.trim()).filter((line) => line.length > 0);
  if (lines.length < bounds.min || lines.length > bounds.max) {
    rejected(`${name} needs ${String(bounds.min)} to ${String(bounds.max)} lines, not ${String(lines.length)}`);
  }
  for (const line of lines) {
    // Quoted back to the step no longer than a line may be: never a long answer echoed into its next prompt.
    const quoted = `"${line.slice(0, LINE_MAX)}${line.length > LINE_MAX ? "…" : ""}"`;
    if (line.length > LINE_MAX) rejected(`${name}: ${quoted} is too long (${String(LINE_MAX)} characters at most)`);
    if (/\p{Cc}/u.test(line)) rejected(`${name}: ${quoted} has a break inside it; give each its own line`);
    if (/…|\.\.\./.test(line)) rejected(`${name}: ${quoted} — no ellipses; say it plainly`);
    if (line.split(/\s+/).length < LINE_MIN_WORDS) rejected(`${name}: ${quoted} is too short to be a whole sentence`);
    if (breaksSentence(line)) rejected(`${name}: ${quoted} holds more than one sentence; give each its own line`);
  }
  const last = lines.at(-1) ?? "";
  if (!/[.!?]["”’')]?$/.test(last)) {
    rejected(`${name}: its last line, "${last.slice(0, LINE_MAX)}", doesn't end as a sentence does`);
  }
  return lines.join("\n");
}

/** The question and its options, checked: three to five, none twice, each from a day the plan has, each short. Ids in order. */
function checkCarry(raw: { question: string; options: { day: number; text: string }[] }, plan: StoryPlan): StoryCarry {
  const question = raw.question.trim();
  if (question.length > STORY_LENGTHS.question) rejected(`The question is too long (${String(STORY_LENGTHS.question)} characters at most)`);
  const { min, max } = CARRY_OPTIONS;
  if (raw.options.length < min || raw.options.length > max) rejected(`Offer ${String(min)} to ${String(max)} options to carry, not ${String(raw.options.length)}`);
  const planDays = new Set(plan.days.map((day) => day.dayNumber));
  const seen = new Set<string>();
  const options = raw.options.map(({ day, text }, at) => {
    const trimmed = text.trim();
    // Its length first: an option is never quoted back longer than it may be.
    if (trimmed.length > STORY_LENGTHS.option) rejected(`An option is too long (${String(STORY_LENGTHS.option)} characters at most)`);
    if (seen.has(trimmed.toLowerCase())) rejected(`The option "${trimmed}" is offered twice`);
    seen.add(trimmed.toLowerCase());
    if (!planDays.has(day)) rejected(`Day ${String(day)} isn't one of the plan's days: tie each option to one of them`);
    return { id: `c${String(at + 1)}`, day, text: trimmed };
  });
  return { question, options };
}

/**
 * The story step's answer, made certain: each of the plan's days told once,
 * every part in as many lines as `STORY_LINES` allows — every line short
 * enough for its own screen, never a fragment, an ellipsis or two sentences,
 * each part ending its sentence, joined one to a line ("\n"); none of the words
 * that make it a summary; three to five things to carry, each from one of
 * the plan's days; nothing that quotes or copies the sermon; and an anchor
 * of one to three verses inside one of the plan's own passages. Anything
 * else is rejected, with why, for the step to ask again.
 */
export function mapStory(raw: unknown, plan: StoryPlan, sermon: SermonWords): StoryDraft {
  const shaped = planStoryOutputSchema.safeParse(raw);
  if (!shaped.success) rejected("The story came back in the wrong shape");
  const story = shaped.data;
  const count = plan.days.length;
  const told = new Set<number>();
  for (const { day } of story.days) {
    if (told.has(day)) rejected(`Day ${String(day)} is told more than once`);
    told.add(day);
  }
  const everyDay = plan.days.every((day) => told.has(day.dayNumber));
  if (story.days.length !== count || !everyDay) {
    rejected(`Tell each of the plan's ${String(count)} days, numbered as they are`);
  }
  const days = [...story.days]
    .sort((a, b) => a.day - b.day)
    .map(({ day, lines }) => ({ day, line: checkLines(`Day ${String(day)}`, lines, STORY_LINES.day) }));
  const bigIdea = checkLines("The big idea", story.bigIdea, STORY_LINES.bigIdea);
  const closing = checkLines("The closing", story.closing, STORY_LINES.closing);
  const carry = checkCarry(story.carry, plan);
  const everything = [
    // Each part whole, its lines joined: a sentence may run across lines, and so may a copy or a stock phrase.
    ...[...days.map(({ line }) => line), bigIdea, closing].map((text) => text.replace(/\n/g, " ")),
    carry.question,
    ...carry.options.map(({ text }) => text),
  ];
  for (const text of everything) {
    const word = giveaway(text);
    if (word) rejected(`Don't use "${word}": say it the way a friend would`);
    const problem = quoteProblem(text, sermon);
    if (problem) rejected(`A line ${problem}: say it in your own words`);
  }

  const anchorReference = story.anchor.reference.trim();
  const anchor = parsed(anchorReference);
  if (!anchor) rejected(`The anchor "${anchorReference}" isn't a passage of one chapter, written as "Book chapter:verse-verse"`);
  const passages = plan.days.flatMap((day) => day.passages).map(parsed).filter((p): p is BibleReference => p !== null);
  if (!passages.some((passage) => within(anchor, passage))) rejected(`The anchor ${anchorReference} isn't one of the plan's passages`);
  if (anchor.verseEnd - anchor.verseStart + 1 > ANCHOR_VERSES) rejected(`The anchor ${anchorReference} is too long: three verses at most`);

  return { days, bigIdea, anchorReference, closing, carry };
}
