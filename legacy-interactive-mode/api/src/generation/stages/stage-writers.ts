import { z, type ZodType } from "zod";

import { AppError } from "../../http/errors.js";
import { FACULTIES, type Faculty } from "../journey.js";
import { verseText, type DayPassage } from "../stage-scripture.js";
import type { TranscriptSegment } from "../transcript.js";
import type { WrittenEntry } from "./formation.js";
import type { Masterplan } from "./masterplan.js";
import type { MomentsContent } from "./moments.js";
import type { Outline, OutlineDay } from "./outline.js";
import type { VoiceProfile } from "./voice-profile.js";
import type { WordBank } from "../word-bank.js";

// Structured Outputs supports only plain JSON Schema constraints; the rest is checked by the day's own checks.
const question = z.string().min(1).max(200);
const paragraphs = z.array(z.string().max(300));
const position = z.object({ line: z.string().max(120), closing: paragraphs });

/** What each stage writer returns: only its own stage's words. Lines, phrases, verse and point come from the masterplan. */
export const stageOutputSchemas = {
  see: z.object({ question, options: z.array(z.object({ label: z.string().min(1).max(40), line: z.string().max(120), feedback: paragraphs })).max(4) }),
  hear: z.object({ question, steps: z.array(z.string().min(1).max(200)).max(4), answer: paragraphs, reflection: z.string().min(1).max(160) }),
  understand: z.object({ question, phrases: z.array(z.object({ feedback: paragraphs })).max(3) }),
  do: z.object({ question, choices: z.array(z.object({ action: z.string().min(1).max(200), howTo: z.string().max(300) })).max(4) }),
  speak: z.object({ question, answer: paragraphs, starter: z.string().min(1).max(60) }),
  examine: z.object({ question, scale: z.object({ notYet: position, beginning: position, practicing: position }) }),
} satisfies Record<Faculty, ZodType>;
export const closingOutputSchema = z.object({ line: z.string().min(1).max(200), nextQuestion: z.string().min(1).max(200).nullable() });

/**
 * A stage writer's words joined to its masterplan facts, in the shape the day's
 * checks read: Hear's lines, Understand's phrases, the verse and the point are
 * the masterplan's, so a writer can't move them.
 */
export function writtenEntry(faculty: Faculty, raw: unknown, plan: Masterplan): WrittenEntry {
  const parsed = stageOutputSchemas[faculty].safeParse(raw);
  if (!parsed.success) throw new AppError("INTERNAL", `The ${faculty} stage came back in the wrong shape`);
  const facts = plan.stages[faculty];
  const entry: WrittenEntry = {
    faculty, pointId: facts.pointId, question: parsed.data.question, answer: [], reflection: null, options: [], steps: [], phrases: [], choices: [],
    starter: null, scale: null, verseReference: facts.verse?.reference ?? null, phraseBSB: facts.verse?.phraseBSB ?? null, phraseKJV: facts.verse?.phraseKJV ?? null,
  };
  const written = parsed.data as Record<string, unknown>;
  const matched = <T>(items: readonly T[], expected: number, what: string) => {
    if (items.length !== expected) throw new AppError("INTERNAL", `The ${faculty} stage: ${faculty} needs one ${what} for each of the masterplan's ${expected}`);
    return items;
  };
  switch (faculty) {
    case "see": return { ...entry, options: written.options as WrittenEntry["options"] };
    case "hear": {
      const texts = matched(written.steps as string[], plan.stages.hear.steps.length, "step");
      return { ...entry, answer: written.answer as string[], reflection: written.reflection as string,
        steps: plan.stages.hear.steps.map((step, index) => ({ line: step.line, text: texts[index]! })) };
    }
    case "understand": {
      const feedback = matched(written.phrases as Array<{ feedback: string[] }>, plan.stages.understand.phrases.length, "phrase");
      return { ...entry, phrases: plan.stages.understand.phrases.map((phrase, index) => ({ phraseBSB: phrase.phraseBSB, phraseKJV: phrase.phraseKJV, feedback: feedback[index]!.feedback })) };
    }
    case "do": return { ...entry, choices: written.choices as WrittenEntry["choices"] };
    case "speak": return { ...entry, answer: written.answer as string[], starter: written.starter as string };
    case "examine": return { ...entry, scale: written.scale as WrittenEntry["scale"] };
  }
}

/** What every stage packet is built from. */
export interface StagePacketContext {
  voice: VoiceProfile;
  /** Every word the preacher says, by part of speech: the words the stage is written in. */
  wordBank: WordBank;
  outline: Outline;
  day: OutlineDay;
  tomorrow: OutlineDay | null;
  blocks: readonly TranscriptSegment[];
  moments: MomentsContent;
  passages: readonly DayPassage[];
}

const voiceOf = (voice: VoiceProfile) => {
  const { notes: _left, ...rules } = voice;
  return rules;
};
const statementOf = (outline: Outline, pointId: string) => outline.points.find((point) => point.id === pointId)?.statement ?? null;

/**
 * Everything one stage writer needs, filled in by code from the masterplan: the
 * voice profile, the word bank, the day's teaching and argument, its own facts
 * with the verse text, and what the stages either side do. Never the sermon's
 * own lines: a writer has only the word bank to write with.
 */
export function stagePacket(faculty: Faculty, plan: Masterplan, context: StagePacketContext): unknown {
  const facts = plan.stages[faculty];
  const index = FACULTIES.indexOf(faculty);
  const neighbour = (at: number) => {
    const name = FACULTIES[at];
    return name ? { stage: name, focus: plan.stages[name].focus } : null;
  };
  const verse = facts.verse ? {
    reference: facts.verse.reference,
    BSB: verseText(facts.verse.reference, context.passages, "BSB"), KJV: verseText(facts.verse.reference, context.passages, "KJV"),
    highlightBSB: facts.verse.phraseBSB, highlightKJV: facts.verse.phraseKJV,
  } : null;
  const clip = (moment: MomentsContent["see"]) => (moment ? { label: moment.label, listenFor: moment.listenFor } : null);
  const lineOf = (number: number) => context.moments.hear?.lines.find((line) => line.number === number)?.text ?? "";
  const own: Record<Faculty, () => Record<string, unknown>> = {
    see: () => ({ clip: clip(context.moments.see), situations: plan.stages.see.situations.map((item) => item.situation) }),
    hear: () => ({ clip: clip(context.moments.hear), steps: plan.stages.hear.steps.map((step) => ({ said: step.whatIsSaid, line: lineOf(step.line) })),
      reflectionFocus: plan.stages.hear.reflectionFocus.statement }),
    understand: () => ({ phrases: plan.stages.understand.phrases.map((phrase) => ({ BSB: phrase.phraseBSB, KJV: phrase.phraseKJV, howSermonUsesIt: phrase.howSermonUsesIt })) }),
    do: () => ({ actions: plan.stages.do.actions.map((item) => item.action) }),
    speak: () => ({ conviction: plan.stages.speak.conviction.statement }),
    examine: () => ({ practice: plan.stages.examine.practice.statement }),
  };
  return {
    speakerName: context.outline.speakerName,
    voice: voiceOf(context.voice),
    wordBank: context.wordBank,
    day: { dayNumber: context.day.dayNumber, title: context.day.title, centralTeaching: plan.centralTeaching, argument: plan.argument.map((step) => step.statement) },
    stage: { name: faculty, focus: facts.focus, point: statementOf(context.outline, facts.pointId), verse, ...own[faculty]() },
    before: neighbour(index - 1),
    after: neighbour(index + 1),
  };
}

/** What the day's closing is written from: the truth to carry, and where tomorrow begins. */
export function closingPacket(plan: Masterplan, context: StagePacketContext): unknown {
  const pointsOf = (of: OutlineDay) => context.outline.points.filter((point) => of.pointIds.includes(point.id)).map((point) => point.statement);
  return {
    speakerName: context.outline.speakerName,
    voice: voiceOf(context.voice),
    wordBank: context.wordBank,
    day: { dayNumber: context.day.dayNumber, title: context.day.title, focus: context.day.focus, centralTeaching: plan.centralTeaching },
    truth: plan.closing.truth.statement,
    tomorrow: context.tomorrow ? { points: pointsOf(context.tomorrow) } : null,
  };
}
