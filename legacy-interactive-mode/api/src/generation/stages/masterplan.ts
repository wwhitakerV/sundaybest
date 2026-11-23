import { z } from "zod";

import { AppError } from "../../http/errors.js";
import { blockNumbers } from "../blocks.js";
import { FACULTIES, stageScriptureSchema, type Faculty, type SermonPoint, type StageScripture } from "../journey.js";
import { fallbackVerse, narrowVerse, placeVerse, stagePhrase, type DayPassage } from "../stage-scripture.js";
import { normalizeSourceText } from "../transcript.js";
import type { MomentsContent } from "./moments.js";
import type { OutlineDay } from "./outline.js";

// Structured Outputs supports only plain JSON Schema constraints; the rest is checked in `mapMasterplan`.
const block = z.string().min(1).max(20);
const fact = z.object({ statement: z.string().min(1).max(300), block });
const stageBase = {
  pointId: z.string().min(1).max(40),
  /** What this stage adds to the day, in one sentence: the day's argument, a line per stage. */
  focus: z.string().min(1).max(300),
  sourceBlocks: z.array(block).max(8),
  verseReference: z.string().min(1).max(100),
  highlightBSB: z.string().max(200).nullable(),
  highlightKJV: z.string().max(200).nullable(),
};

/** One day's facts, every one pointing at the day's own blocks, lines or verses: what each stage writer writes from. Never shown to readers. */
export const masterplanOutputSchema = z.object({
  centralTeaching: z.string().min(1).max(300),
  argument: z.array(z.object({ pointId: z.string().min(1).max(40), statement: z.string().min(1).max(300), block })).max(8),
  stages: z.object({
    see: z.object({ ...stageBase, situations: z.array(z.object({ situation: z.string().min(1).max(240), block })).max(4) }),
    hear: z.object({ ...stageBase, steps: z.array(z.object({ line: z.number().int(), whatIsSaid: z.string().min(1).max(240) })).max(4), reflectionFocus: fact }),
    understand: z.object({ ...stageBase, phrases: z.array(z.object({ phraseBSB: z.string().max(200).nullable(), phraseKJV: z.string().max(200).nullable(),
      howSermonUsesIt: z.string().min(1).max(300), block })).max(3) }),
    do: z.object({ ...stageBase, actions: z.array(z.object({ action: z.string().min(1).max(240), block })).max(4) }),
    speak: z.object({ ...stageBase, conviction: fact }),
    examine: z.object({ ...stageBase, practice: fact }),
  }),
  closing: z.object({ truth: fact }),
});
export type MasterplanOutput = z.infer<typeof masterplanOutputSchema>;

// The checked masterplan: blocks as numbers, a block outside today as null, verses placed and their words found.
const checkedBlock = z.number().int().positive().nullable();
const checkedFact = z.object({ statement: z.string(), block: checkedBlock });
const checkedBase = { pointId: z.string(), focus: z.string(), sourceBlocks: z.array(z.number().int().positive()), verse: stageScriptureSchema.nullable() };
export const masterplanSchema = z.object({
  centralTeaching: z.string(),
  argument: z.array(z.object({ pointId: z.string(), statement: z.string(), block: checkedBlock })),
  stages: z.object({
    see: z.object({ ...checkedBase, situations: z.array(z.object({ situation: z.string(), block: checkedBlock })) }),
    hear: z.object({ ...checkedBase, steps: z.array(z.object({ line: z.number().int(), whatIsSaid: z.string() })), reflectionFocus: checkedFact }),
    understand: z.object({ ...checkedBase, phrases: z.array(z.object({ phraseBSB: z.string().nullable(), phraseKJV: z.string().nullable(),
      howSermonUsesIt: z.string(), block: checkedBlock })) }),
    do: z.object({ ...checkedBase, actions: z.array(z.object({ action: z.string(), block: checkedBlock })) }),
    speak: z.object({ ...checkedBase, conviction: checkedFact }),
    examine: z.object({ ...checkedBase, practice: checkedFact }),
  }),
  closing: z.object({ truth: checkedFact }),
  notes: z.array(z.string()).default([]),
});
export type Masterplan = z.infer<typeof masterplanSchema>;

/** What a day's masterplan is checked against. */
export interface MasterplanContext {
  day: OutlineDay;
  points: readonly SermonPoint[];
  /** The day's own transcript blocks: no fact may point outside them. */
  blocks: readonly number[];
  moments: MomentsContent;
  passages: readonly DayPassage[];
}

const HEAR_STEPS = { least: 3, most: 4 } as const;
const EXACTLY = 3;

/**
 * A day's masterplan, checked fact by fact: every point is today's, every block
 * is in today's part of the sermon, every verse is one to three verses of the
 * day's passages, every phrase is word for word in its verse, Hear's steps sit
 * on the clip's lines in its order, and See's situations and Do's actions are
 * three different ones. What fails is written again, told why; on the last
 * attempt it's put right or dropped, noted.
 */
export function mapMasterplan(raw: unknown, context: MasterplanContext, attempt: { last: boolean }): Masterplan {
  const { day } = context;
  const parsed = masterplanOutputSchema.safeParse(raw);
  if (!parsed.success) throw new AppError("INTERNAL", `The masterplan for day ${day.dayNumber} came back in the wrong shape`);
  const plan = parsed.data;
  const notes: string[] = [];
  const refuse = (problem: string, kept: string) => {
    if (!attempt.last) throw new AppError("INTERNAL", `Day ${day.dayNumber}'s ${problem}`);
    notes.push(`Day ${day.dayNumber}'s ${problem}; ${kept}.`);
  };
  const todays = new Set(context.blocks);
  const blockOf = (written: string, label: string): number | null => {
    const number = blockNumbers(written)[0];
    if (number !== undefined && todays.has(number)) return number;
    refuse(`${label} points at ${written}, which isn't in today's part of the sermon`, "that block is dropped");
    return null;
  };
  const pointOf = (written: string, label: string): string => {
    const id = written.trim();
    if (day.pointIds.includes(id)) return id;
    refuse(`${label} point ${id} isn't one of today's`, `it counts as ${day.pointIds[0]}`);
    return day.pointIds[0] ?? id;
  };
  const distinct = (items: readonly string[], what: string, label: string) => {
    if (items.length !== EXACTLY) refuse(`${label} needs ${EXACTLY} ${what}`, `it keeps ${items.length}`);
    if (new Set(items.map(normalizeSourceText)).size < items.length) refuse(`${label} ${what} repeat each other`, "they're kept");
  };

  const verseOf = (faculty: Faculty, written: MasterplanOutput["stages"][Faculty], phrases: readonly (string | null)[]): StageScripture | null => {
    if (context.passages.length === 0) return null;
    const words = [written.highlightBSB, written.highlightKJV, ...phrases].filter((text): text is string => Boolean(text));
    const cut = narrowVerse(written.verseReference, context.passages, words);
    if (cut) notes.push(`Day ${day.dayNumber}'s ${faculty} verse ${written.verseReference} is ${cut.count} verses; it shows ${cut.reference}.`);
    const placed = cut ? { reference: cut.reference } : placeVerse(written.verseReference, context.passages);
    const fallback = fallbackVerse(context.passages);
    if (placed.problem) refuse(`${faculty} verse ${placed.problem}`, `it shows ${fallback ?? "no verse"} instead`);
    const reference = placed.reference ?? fallback;
    if (reference === null) return null;
    const highlight = (text: string | null, translation: "BSB" | "KJV") => {
      const kept = stagePhrase(text, reference, context.passages, translation);
      if (text !== null && kept === null) notes.push(`Day ${day.dayNumber}'s ${faculty} ${translation} highlight isn't in ${reference}; it's dropped.`);
      return kept;
    };
    return { reference, phraseBSB: highlight(written.highlightBSB, "BSB"), phraseKJV: highlight(written.highlightKJV, "KJV") };
  };
  const baseOf = (faculty: Faculty, phrases: readonly (string | null)[] = []) => {
    const written = plan.stages[faculty];
    return {
      pointId: pointOf(written.pointId, faculty),
      focus: written.focus.trim(),
      sourceBlocks: written.sourceBlocks.map((block) => blockOf(block, `${faculty} source`)).filter((block): block is number => block !== null),
      verse: verseOf(faculty, written, phrases),
    };
  };
  const factOf = (written: { statement: string; block: string }, label: string) => ({ statement: written.statement.trim(), block: blockOf(written.block, label) });

  // Hear's steps, on the clip's lines in its order, or none when they can't stand.
  const stepsOf = () => {
    const clip = context.moments.hear;
    const steps = plan.stages.hear.steps;
    if (!clip) return [];
    const held = new Set(clip.lines.map((line) => line.number));
    const outside = steps.find((step) => !held.has(step.line));
    const problem = steps.length < HEAR_STEPS.least || steps.length > HEAR_STEPS.most ? `hear needs ${HEAR_STEPS.least} to ${HEAR_STEPS.most} steps`
      : outside ? `hear step on line ${outside.line} isn't in the hear clip`
      : steps.some((step, index) => index > 0 && step.line < steps[index - 1]!.line) ? "hear steps are out of the clip's order"
      : null;
    if (problem) {
      refuse(problem, "Hear goes without steps");
      return [];
    }
    return steps.map((step) => ({ line: step.line, whatIsSaid: step.whatIsSaid.trim() }));
  };

  const see = plan.stages.see;
  distinct(see.situations.map((item) => item.situation), "situations", "see");
  const doing = plan.stages.do;
  distinct(doing.actions.map((item) => item.action), "actions", "do");

  // Understand's phrases are found in its placed verse; one not in it is written again, and dropped at the last.
  const understandWritten = plan.stages.understand;
  const understandBase = baseOf("understand", understandWritten.phrases.flatMap((phrase) => [phrase.phraseBSB, phrase.phraseKJV]));
  const phrases = understandWritten.phrases.flatMap((phrase) => {
    const reference = understandBase.verse?.reference;
    const [bsb, kjv] = reference ? [stagePhrase(phrase.phraseBSB, reference, context.passages, "BSB"), stagePhrase(phrase.phraseKJV, reference, context.passages, "KJV")] : [null, null];
    if (bsb === null && kjv === null) {
      refuse(`understand phrase "${phrase.phraseBSB ?? phrase.phraseKJV}" isn't in ${reference ?? "its verse"}`, "it's dropped");
      return [];
    }
    return [{ phraseBSB: bsb, phraseKJV: kjv, howSermonUsesIt: phrase.howSermonUsesIt.trim(), block: blockOf(phrase.block, "understand phrase") }];
  });

  return {
    centralTeaching: plan.centralTeaching.trim(),
    argument: plan.argument.map((step) => ({ pointId: pointOf(step.pointId, "argument"), statement: step.statement.trim(), block: blockOf(step.block, "argument step") })),
    stages: {
      see: { ...baseOf("see"), situations: see.situations.slice(0, EXACTLY).map((item) => ({ situation: item.situation.trim(), block: blockOf(item.block, "see situation") })) },
      hear: { ...baseOf("hear"), steps: stepsOf(), reflectionFocus: factOf(plan.stages.hear.reflectionFocus, "hear reflection focus") },
      understand: { ...understandBase, phrases },
      do: { ...baseOf("do"), actions: doing.actions.slice(0, EXACTLY).map((item) => ({ action: item.action.trim(), block: blockOf(item.block, "do action") })) },
      speak: { ...baseOf("speak"), conviction: factOf(plan.stages.speak.conviction, "speak conviction") },
      examine: { ...baseOf("examine"), practice: factOf(plan.stages.examine.practice, "examine practice") },
    },
    closing: { truth: factOf(plan.closing.truth, "closing truth") },
    notes,
  };
}

/** The day's argument for the review: each stage's focus, in order. */
export function masterplanArgument(plan: Masterplan): Record<Faculty, string> {
  return Object.fromEntries(FACULTIES.map((faculty) => [faculty, plan.stages[faculty].focus])) as Record<Faculty, string>;
}
