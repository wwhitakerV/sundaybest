import { z } from "zod";

import { AppError } from "../http/errors.js";
import type { PlanGenerationInput } from "../providers/plan-generation-provider.js";
import { sermonBlocks } from "./blocks.js";
import { FACULTIES, dayClosingSchema, facultyEntrySchema, type DayClosing, type Faculty, type FacultyEntry } from "./journey.js";
import { sourceContext } from "./prompts/context.js";
import { CLOSING_PROMPT, STAGE_PROMPTS, stageTask } from "./prompts/interactive-stages.js";
import { REPAIR_PROMPT } from "./prompts/repair.js";
import { PROMPT_VERSION } from "./prompts/version.js";
import { dayPassages, verseText, type DayPassage } from "./stage-scripture.js";
import { formationChecks, type FormationContext } from "./stages/formation.js";
import type { Masterplan } from "./stages/masterplan.js";
import { outlineSchema } from "./stages/outline.js";
import { closingOutputSchema, closingPacket, stageOutputSchemas, stagePacket, writtenEntry, type StagePacketContext } from "./stages/stage-writers.js";
import { stepRunner, type PipelineDeps, type StepRunner } from "./step-runner.js";
import { outsideWords, sermonWordBank, type WordBank } from "./word-bank.js";
import { voiceProfileFor, writeDayMasterplan } from "./write-masterplan.js";
import { writeMoments } from "./write-moments.js";

/** The keys that hold words a reader sees, in a stage or a closing as a writer returns it. Everything else is structure. */
const READER_KEYS = new Set(["question", "answer", "reflection", "options", "label", "line", "feedback", "steps", "text", "phrases", "choices",
  "action", "howTo", "starter", "scale", "notYet", "beginning", "practicing", "closing", "nextQuestion"]);

/** Every piece of text a reader sees in a written stage or closing, with where it sits. */
export function readerTexts(written: unknown, path = ""): Array<{ path: string; text: string }> {
  if (typeof written === "string") return written.trim() ? [{ path, text: written }] : [];
  if (Array.isArray(written)) return written.flatMap((item, index) => readerTexts(item, `${path}.${index}`));
  if (written && typeof written === "object") {
    return Object.entries(written).filter(([key]) => READER_KEYS.has(key)).flatMap(([key, value]) => readerTexts(value, path ? `${path}.${key}` : key));
  }
  return [];
}

/** A written stage or closing with some of its reader text replaced, by where it sits; everything else as it was. */
export function withReaderTexts(written: unknown, replacements: ReadonlyMap<string, string>, path = ""): unknown {
  if (typeof written === "string") return replacements.get(path) ?? written;
  if (Array.isArray(written)) return written.map((item, index) => withReaderTexts(item, replacements, `${path}.${index}`));
  if (written && typeof written === "object") {
    return Object.fromEntries(Object.entries(written).map(([key, value]) =>
      [key, READER_KEYS.has(key) ? withReaderTexts(value, replacements, path ? `${path}.${key}` : key) : value]));
  }
  return written;
}

/** How many times a stage's outside words go back for repair before the day's own checks decide. */
const REPAIR_ROUNDS = 3;
const repairOutputSchema = z.object({ texts: z.array(z.object({ id: z.string().min(1).max(200), text: z.string().min(1).max(1200) })) });

/** What one day is written from: the sermon, the steps its masterplan run saved, and where they're kept. */
export interface DayRepair { stage: string; round: number; words: string[] }
export interface WrittenDay { dayNumber: number; faculties: FacultyEntry[]; closing: DayClosing; notes: string[]; repairs: DayRepair[] }

/**
 * One day written from its saved masterplan: the outline, clips, voice profile
 * and masterplan are the ones the masterplan run saved (`mark` names them).
 * Each stage is written once. Any of its text with a word outside the word
 * bank and its verse goes to a small repair, sentence by sentence, while
 * everything else is kept as written; nothing is thrown out.
 */
export async function writeDayFromMasterplan(input: PlanGenerationInput, deps: PipelineDeps, dayNumber: number, mark: string): Promise<WrittenDay> {
  const run = stepRunner(sourceContext(input), `sermon:${input.sermon.externalId}`, deps);
  const outline = outlineSchema.safeParse(await deps.checkpoint?.load("plan"));
  if (!outline.success) throw new AppError("INTERNAL", "This plan has no saved outline to write a day from");
  const day = outline.data.days[dayNumber - 1];
  if (!day) throw new AppError("INTERNAL", `This plan has no day ${dayNumber}`);
  const tomorrow = outline.data.days[dayNumber] ?? null;
  const [moments, passages, voice] = await Promise.all([writeMoments(run, input, outline.data, day, mark), dayPassages(day, deps.bible),
    voiceProfileFor(run, input, deps.voice, PROMPT_VERSION)]);
  const plan = await writeDayMasterplan(run, { input, outline: outline.data, day, tomorrow, moments, passages, mark });
  const wordBank = sermonWordBank((input.transcriptSegments?.map((segment) => segment.text).join(" ")) ?? input.transcript);
  const blocks = sermonBlocks(input.transcriptSegments ?? input.transcript);
  const packets: StagePacketContext = { voice, wordBank, outline: outline.data, day, tomorrow, blocks, moments, passages };
  // Words are repaired before the checks; what the checks still find on any other count is kept, noted, never thrown out.
  const context: FormationContext = { moments, passages, lastDay: tomorrow === null, wordBank };
  const repairs: DayRepair[] = [];
  // The repair is given what the stage teaches, so it keeps the meaning while it changes the words.
  const repaired = (stage: string, written: unknown, verse: string, facts: unknown) =>
    repairWords(run, `${stage} ${dayNumber}`, stage, written, { wordBank, verse, facts }, repairs);

  const writeStage = async (faculty: Faculty) => {
    const result = await run.step({
      kind: "formation", stage: `${faculty} ${dayNumber}`, key: `${faculty} ${dayNumber}@day:${mark}`, resumable: true, layout: "alone",
      instructions: STAGE_PROMPTS[faculty], task: (rejected) => stageTask(stagePacket(faculty, plan, packets), rejected),
      schema: stageOutputSchemas[faculty], schemaName: `sundaybest_stage_${faculty}`, saved: z.object({ entry: facultyEntrySchema, notes: z.array(z.string()) }),
      maxTokens: 8_000, timeoutMs: 90_000,
      map: async (raw) => {
        const verse = verseOf(plan, faculty, passages);
        const facts = (stagePacket(faculty, plan, packets) as { stage: unknown }).stage;
        const fixed = await repaired(faculty, writtenEntry(faculty, raw, plan), verse, facts);
        const checks = formationChecks(input, outline.data, day, { last: true }, context);
        return { entry: checks.entry(fixed as ReturnType<typeof writtenEntry>), notes: checks.notes };
      },
    });
    return result;
  };
  const writeClosing = () => run.step({
    kind: "formation", stage: `closing ${dayNumber}`, key: `closing ${dayNumber}@day:${mark}`, resumable: true, layout: "alone",
    instructions: CLOSING_PROMPT, task: (rejected) => stageTask(closingPacket(plan, packets), rejected),
    schema: closingOutputSchema, schemaName: "sundaybest_stage_closing", saved: z.object({ closing: dayClosingSchema, notes: z.array(z.string()) }),
    maxTokens: 8_000, timeoutMs: 90_000,
    map: async (raw) => {
      const parsed = closingOutputSchema.safeParse(raw);
      if (!parsed.success) throw new AppError("INTERNAL", `The closing for day ${dayNumber} came back in the wrong shape`);
      const fixed = await repaired("closing", parsed.data, "", { truth: plan.closing.truth.statement, centralTeaching: plan.centralTeaching }) as typeof parsed.data;
      const checks = formationChecks(input, outline.data, day, { last: true }, context);
      return { closing: checks.closing(fixed), notes: checks.notes };
    },
  });
  const [stages, closing] = await Promise.all([Promise.all(FACULTIES.map(writeStage)), writeClosing()]);
  return { dayNumber, faculties: stages.map((stage) => stage.entry), closing: closing.closing, notes: [...stages.flatMap((stage) => stage.notes), ...closing.notes], repairs };
}

/** A stage's verse, in both translations: its words are allowed beside the word bank's. */
function verseOf(plan: Masterplan, faculty: Faculty, passages: readonly DayPassage[]): string {
  const reference = plan.stages[faculty].verse?.reference;
  return reference ? [verseText(reference, passages, "BSB"), verseText(reference, passages, "KJV")].join(" ") : "";
}

/**
 * A written stage with every piece of its reader text that uses a word outside
 * the word bank and its verse sent to a repair, together in one small request,
 * and checked again: up to three rounds. Text without outside words is never sent.
 */
async function repairWords(run: StepRunner, name: string, stage: string, written: unknown, source: { wordBank: WordBank; verse: string; facts: unknown },
  repairs: DayRepair[]): Promise<unknown> {
  const { wordBank, verse, facts } = source;
  let current = written;
  for (let round = 1; round <= REPAIR_ROUNDS; round++) {
    const bad = readerTexts(current).map((item) => ({ ...item, outside: outsideWords(item.text, wordBank, verse) })).filter((item) => item.outside.length > 0);
    if (bad.length === 0) return current;
    repairs.push({ stage, round, words: [...new Set(bad.flatMap((item) => item.outside))] });
    const texts = bad.map((item) => ({ id: item.path, text: item.text, wordsToReplace: item.outside, verse }));
    const fixed = await run.step({
      kind: "formation", stage: `repair ${name}`, key: `repair ${name}@${JSON.stringify(texts)}`, resumable: false, layout: "alone",
      instructions: REPAIR_PROMPT, task: () => JSON.stringify({ stage: facts, wordBank, texts }), schema: repairOutputSchema, schemaName: "sundaybest_repair",
      saved: repairOutputSchema, maxTokens: 4_000, timeoutMs: 60_000, attempts: 1, map: (raw) => repairOutputSchema.parse(raw),
    });
    const known = new Set(bad.map((item) => item.path));
    current = withReaderTexts(current, new Map(fixed.texts.filter((item) => known.has(item.id)).map((item) => [item.id, item.text])));
  }
  return current;
}
