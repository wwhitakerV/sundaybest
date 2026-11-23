import type { PlanGenerationInput } from "../providers/plan-generation-provider.js";
import { sermonBlocks } from "./blocks.js";
import { endPadSeconds, hasPunctuation, linesOf, runsOf, spokenWords, stretchesOf } from "./moments.js";
import { EDIT_INSTRUCTIONS, PICK_INSTRUCTIONS, SENTENCES_INSTRUCTIONS, editTask, pickTask, sentencesTask } from "./prompts/moments.js";
import { namedChapters } from "./scripture.js";
import { sermonWords } from "./sermon-quotes.js";
import { NO_MOMENTS, editOutputSchema, mapEdit, mapPicks, mapSentences, momentsContentSchema, picksSchema, pickOutputSchema, sentencesOutputSchema, type MomentsContent } from "./stages/moments.js";
import type { Outline, OutlineDay } from "./stages/outline.js";
import type { StepRunner } from "./step-runner.js";
import { hasTranscriptTiming } from "./transcript.js";

const LIMITS = { maxTokens: 16_000, timeoutMs: 150_000 };

/**
 * A day's See and Hear clips: judged by the model, not by rules, in numbered
 * lines of the part of the sermon the day carries. It picks them, then a
 * second call edits each cut, within limits, as a film editor would; code holds
 * only the lengths, the overlap and the limits. A sermon with no timing, or a
 * day with no timed point, has none, and its stages stand as written.
 */
export async function writeMoments(run: StepRunner, input: PlanGenerationInput, outline: Outline, day: OutlineDay, mark: string): Promise<MomentsContent> {
  const segments = input.transcriptSegments;
  if (!segments || !hasTranscriptTiming(segments)) return NO_MOMENTS;
  const words = spokenWords(segments);
  const runs = runsOf(words, stretchesOf(day.pointIds, outline.points, sermonBlocks(segments)));
  if (runs.length === 0) return { ...NO_MOMENTS, notes: [`Day ${day.dayNumber} has no timed point; it goes without clips.`] };

  let starts: readonly number[] | null = null;
  if (!hasPunctuation(words)) {
    const wordCount = runs.reduce((sum, one) => sum + one.last - one.first + 1, 0);
    const marked = await run.step({
      kind: "formation", stage: `sentences ${day.dayNumber}`, key: `sentences ${day.dayNumber}@${mark}`, resumable: true,
      instructions: SENTENCES_INSTRUCTIONS, task: (rejected) => sentencesTask(words, runs, rejected),
      schema: sentencesOutputSchema, schemaName: "sundaybest_sentences", saved: sentencesOutputSchema, ...LIMITS,
      map: (raw, attempt) => mapSentences(raw, wordCount, day.dayNumber, attempt),
    });
    starts = marked.sentenceStarts;
  }
  const lines = linesOf(words, runs, starts);
  const sermon = sermonWords(input, outline.speakerName);
  const chapters = namedChapters(segments.map((segment) => segment.text).join(" "));
  const picks = await run.step({
    kind: "formation", stage: `clips ${day.dayNumber}`, key: `clips ${day.dayNumber}@${mark}`, resumable: true,
    instructions: PICK_INSTRUCTIONS, task: (rejected) => pickTask(outline, day, lines, rejected),
    schema: pickOutputSchema, schemaName: "sundaybest_clip_pick", saved: picksSchema, ...LIMITS,
    map: (raw, attempt) => mapPicks(raw, lines, words, sermon, chapters, day.dayNumber, attempt),
  });
  if (!picks.see && !picks.hear) return { ...NO_MOMENTS, notes: picks.notes };
  return run.step({
    kind: "formation", stage: `clip edit ${day.dayNumber}`, key: `clip edit ${day.dayNumber}@${mark}`, resumable: true,
    instructions: EDIT_INSTRUCTIONS, task: (rejected) => editTask(picks, lines, rejected),
    schema: editOutputSchema, schemaName: "sundaybest_clip_edit", saved: momentsContentSchema, ...LIMITS,
    map: (raw, attempt) => mapEdit(raw, picks, lines, words, endPadSeconds(segments), day.dayNumber, attempt),
  });
}
