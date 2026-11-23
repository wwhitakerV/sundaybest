import { z } from "zod";

import { AppError } from "../../http/errors.js";
import { framingProblem } from "../framing.js";
import { sermonMomentSchema } from "../journey.js";
import { clipTimes, editProblem, momentProblem, rangesOverlap, type LineRange, type MomentLine, type SpokenWord } from "../moments.js";
import { quoteProblem, type SermonWords } from "../sermon-quotes.js";

// Structured Outputs supports only plain JSON Schema constraints; the rest is checked below.
const pickedClip = z.object({
  startLine: z.number().int(),
  endLine: z.number().int(),
  label: z.string().min(1).max(60),
  listenFor: z.string().min(1).max(120),
});
export const pickOutputSchema = z.object({ see: pickedClip, hear: pickedClip });

const editedClip = z.object({ startLine: z.number().int(), endLine: z.number().int(), reason: z.string().max(200) });
export const editOutputSchema = z.object({ see: editedClip, hear: editedClip });

export const sentencesOutputSchema = z.object({ sentenceStarts: z.array(z.number().int()) });

const keptClip = pickedClip;
/** A day's two picks, as kept for a re-run. Either can be missing, when nothing could stand. */
export const picksSchema = z.object({ see: keptClip.nullable(), hear: keptClip.nullable(), notes: z.array(z.string()).default([]) });
export type Picks = z.infer<typeof picksSchema>;
type Picked = z.infer<typeof pickedClip>;

/** Its time on the video, and its words for the writing step: those never reach a reader. */
const placedMomentSchema = sermonMomentSchema.safeExtend({
  captions: z.string(),
  /** Its numbered lines, so Hear's steps can say where the preacher makes each one. */
  lines: z.array(z.object({ number: z.number().int(), text: z.string() })).default([]),
});
export const momentsContentSchema = z.object({
  see: placedMomentSchema.nullable(),
  hear: placedMomentSchema.nullable(),
  notes: z.array(z.string()).default([]),
});
export type MomentsContent = z.infer<typeof momentsContentSchema>;

export const NO_MOMENTS: MomentsContent = { see: null, hear: null, notes: [] };

const STAGES = ["see", "hear"] as const;

/** Sentence starts marked by the model for captions with no punctuation; too few are marked again, and accepted at the last. */
export function mapSentences(raw: unknown, wordCount: number, dayNumber: number, attempt: { last: boolean }): { sentenceStarts: number[] } {
  const parsed = sentencesOutputSchema.safeParse(raw);
  if (!parsed.success) throw new AppError("INTERNAL", `The sentences for day ${dayNumber} came back in the wrong shape`);
  const enough = parsed.data.sentenceStarts.length >= wordCount / 45;
  if (!enough && !attempt.last) throw new AppError("INTERNAL", `Only ${parsed.data.sentenceStarts.length} sentences marked in ${wordCount} words`);
  return { sentenceStarts: parsed.data.sentenceStarts };
}

/**
 * The model's two clips. A clip that can't stand is picked again, told why; on
 * the last attempt the day keeps what can stand and goes without the rest,
 * noted, since a stage reads as written without its clip.
 */
export function mapPicks(raw: unknown, lines: readonly MomentLine[], words: readonly SpokenWord[], sermon: SermonWords, chapters: readonly string[], dayNumber: number, attempt: { last: boolean }): Picks {
  const parsed = pickOutputSchema.safeParse(raw);
  if (!parsed.success) {
    if (attempt.last) return { see: null, hear: null, notes: [`Day ${dayNumber}'s clips came back in the wrong shape; it goes without them.`] };
    throw new AppError("INTERNAL", `The clips for day ${dayNumber} came back in the wrong shape`);
  }
  const problemOf = (name: string, clip: Picked) => momentProblem(name, clip, lines, words)
    ?? framingProblem(clip.label, chapters) ?? quoteProblem(clip.label, sermon)
    ?? framingProblem(clip.listenFor, chapters) ?? quoteProblem(clip.listenFor, sermon);
  const notes: string[] = [];
  const kept: Record<(typeof STAGES)[number], Picked | null> = { see: null, hear: null };
  for (const name of STAGES) {
    const problem = problemOf(name, parsed.data[name]);
    if (problem && !attempt.last) throw new AppError("INTERNAL", `Day ${dayNumber}'s ${problem}`);
    if (problem) notes.push(`Day ${dayNumber}'s ${problem}; it goes without that clip.`);
    else kept[name] = parsed.data[name];
  }
  if (kept.see && kept.hear && rangesOverlap(kept.see, kept.hear)) {
    if (!attempt.last) throw new AppError("INTERNAL", `Day ${dayNumber}'s see and hear clips overlap; pick moments that don't`);
    notes.push(`Day ${dayNumber}'s see and hear clips overlapped; it goes without hear's.`);
    kept.hear = null;
  }
  return { ...kept, notes };
}

/**
 * The editor's cut of the picks, placed on the video. An edit that goes too far
 * from the pick, or can't stand, is edited again, told why; on the last attempt
 * the pick stands, noted.
 */
export function mapEdit(raw: unknown, picks: Picks, lines: readonly MomentLine[], words: readonly SpokenWord[], padSeconds: number, dayNumber: number, attempt: { last: boolean }): MomentsContent {
  const parsed = editOutputSchema.safeParse(raw);
  if (!parsed.success && !attempt.last) throw new AppError("INTERNAL", `The edit for day ${dayNumber} came back in the wrong shape`);
  const notes = [...picks.notes];
  const cut = (name: (typeof STAGES)[number]): LineRange | null => {
    const pick = picks[name];
    if (!pick) return null;
    const edit = parsed.data?.[name];
    if (!edit) return pick;
    const problem = momentProblem(name, edit, lines, words) ?? editProblem(name, pick, edit, lines, words);
    if (!problem) return edit;
    if (!attempt.last) throw new AppError("INTERNAL", `Day ${dayNumber}'s ${problem}`);
    notes.push(`Day ${dayNumber}'s edit of ${problem}; the pick stands.`);
    return pick;
  };
  let [see, hear] = [cut("see"), cut("hear")];
  if (see && hear && rangesOverlap(see, hear)) {
    if (!attempt.last) throw new AppError("INTERNAL", `Day ${dayNumber}'s see and hear clips overlap after the edit`);
    notes.push(`Day ${dayNumber}'s edit made its clips overlap; the picks stand.`);
    [see, hear] = [picks.see, picks.hear];
  }
  const place = (name: (typeof STAGES)[number], range: LineRange | null) => {
    const pick = picks[name];
    if (!pick || !range) return null;
    const { startSeconds, endSeconds } = clipTimes(lines, words, range.startLine, range.endLine, padSeconds);
    const held = lines.slice(range.startLine - 1, range.endLine).map((line, index) => ({ number: range.startLine + index, text: line.text }));
    const captions = held.map((line) => line.text).join(" ");
    return { startSeconds, endSeconds, label: pick.label.trim(), listenFor: pick.listenFor.trim(), captions, lines: held };
  };
  return { see: place("see", see), hear: place("hear", hear), notes };
}
