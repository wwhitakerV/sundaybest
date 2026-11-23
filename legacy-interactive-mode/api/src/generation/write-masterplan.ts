import { z } from "zod";

import type { PlanGenerationInput } from "../providers/plan-generation-provider.js";
import { sermonBlocks } from "./blocks.js";
import { dayBlocks } from "./day-blocks.js";
import { FACULTIES, dayClosingSchema, facultyEntrySchema, type Faculty } from "./journey.js";
import { CLOSING_PROMPT, STAGE_PROMPTS, stageTask } from "./prompts/interactive-stages.js";
import { MASTERPLAN_INSTRUCTIONS, masterplanTask } from "./prompts/masterplan.js";
import { VOICE_PROFILE_INSTRUCTIONS, voiceProfileTask } from "./prompts/voice-profile.js";
import { sermonWords } from "./sermon-quotes.js";
import type { DayPassage } from "./stage-scripture.js";
import { formationChecks, type FormationContent, type FormationContext } from "./stages/formation.js";
import { mapMasterplan, masterplanArgument, masterplanOutputSchema, masterplanSchema, type Masterplan } from "./stages/masterplan.js";
import type { MomentsContent } from "./stages/moments.js";
import type { Outline, OutlineDay } from "./stages/outline.js";
import { closingOutputSchema, closingPacket, stageOutputSchemas, stagePacket, writtenEntry, type StagePacketContext } from "./stages/stage-writers.js";
import { mapVoiceProfile, voiceProfileOutputSchema, voiceProfileSchema, type VoiceProfile } from "./stages/voice-profile.js";
import type { StepRunner, VoiceStore } from "./step-runner.js";
import type { WordBank } from "./word-bank.js";

/** What the profile and masterplan may take: each about the size of the plan step. A stage writer's job is small. */
const LIMITS = { large: { maxTokens: 16_000, timeoutMs: 150_000 }, stage: { maxTokens: 8_000, timeoutMs: 90_000 } };
/** A stage writer's tries: each is small, and held to the preacher's words, so it gets more than the usual three. */
const STAGE_ATTEMPTS = 5;

/**
 * The sermon's voice profile: kept from an earlier plan of the sermon when
 * there is one, otherwise written once, checked against the transcript, and
 * kept for every plan after. A failed save never fails the plan.
 */
export async function voiceProfileFor(run: StepRunner, input: PlanGenerationInput, store: VoiceStore | undefined, version: string): Promise<VoiceProfile> {
  const kept = voiceProfileSchema.safeParse(await store?.load().catch(() => null));
  if (kept.success) return kept.data;
  const blocks = sermonBlocks(input.transcriptSegments ?? input.transcript);
  const profile = await run.step({
    kind: "formation", stage: "voice", key: `voice@${version}`, resumable: true, instructions: VOICE_PROFILE_INSTRUCTIONS,
    task: (rejected) => voiceProfileTask(blocks.length, rejected), schema: voiceProfileOutputSchema, schemaName: "sundaybest_voice",
    saved: voiceProfileSchema, ...LIMITS.large, map: (raw, attempt) => mapVoiceProfile(raw, blocks, sermonWords(input, null), attempt),
  });
  await store?.save(profile).catch(() => undefined);
  return profile;
}

const stageResultSchema = z.object({ entry: facultyEntrySchema, notes: z.array(z.string()).default([]) });
const closingResultSchema = z.object({ closing: dayClosingSchema, notes: z.array(z.string()).default([]) });

/** What a day's masterplan and stages are written from. */
export interface MasterplanDay {
  input: PlanGenerationInput;
  outline: Outline;
  day: OutlineDay;
  tomorrow: OutlineDay | null;
  moments: MomentsContent;
  passages: readonly DayPassage[];
  voice: VoiceProfile;
  wordBank: WordBank;
  /** Names what the day was written from, so saved steps are reused only for the same outline. */
  mark: string;
  fingerprint: (value: unknown) => string;
}

/**
 * One day of faculties, written in parts: its masterplan first, then its six
 * stages and closing all at once, each from its own packet, each checked as
 * the single writer's day is and written again on its own when it fails. The
 * day comes back in the same shape the single writer's does.
 */
/** A day's masterplan: its facts, checked, and saved so the day phase can write from them later. Nothing a reader sees. */
export function writeDayMasterplan(run: StepRunner, source: Pick<MasterplanDay, "input" | "outline" | "day" | "tomorrow" | "moments" | "passages" | "mark">): Promise<Masterplan> {
  const { input, outline, day, tomorrow, moments, passages } = source;
  const blocks = sermonBlocks(input.transcriptSegments ?? input.transcript);
  const own = dayBlocks(day.pointIds, outline.points, blocks.length);
  return run.step({
    kind: "formation", stage: `masterplan ${day.dayNumber}`, key: `masterplan ${day.dayNumber}@${source.mark}`, resumable: true,
    instructions: MASTERPLAN_INSTRUCTIONS, task: (rejected) => masterplanTask(input, outline, day, tomorrow, moments, passages, blocks, own, rejected),
    schema: masterplanOutputSchema, schemaName: "sundaybest_masterplan", saved: masterplanSchema, ...LIMITS.large,
    map: (raw, attempt) => mapMasterplan(raw, { day, points: outline.points, blocks: own, moments, passages }, attempt),
  });
}

export async function writeMasterplanDay(run: StepRunner, source: MasterplanDay): Promise<FormationContent> {
  const { input, outline, day, tomorrow, moments, passages, voice, wordBank } = source;
  const blocks = sermonBlocks(input.transcriptSegments ?? input.transcript);
  const plan = await writeDayMasterplan(run, source);

  const context: FormationContext = { moments, passages, lastDay: tomorrow === null, wordBank };
  const packets: StagePacketContext = { voice, wordBank, outline, day, tomorrow, blocks, moments, passages };
  const planMark = source.fingerprint([plan, voice.summary]);
  const writeStage = (faculty: Faculty) => run.step({
    kind: "formation", stage: `${faculty} ${day.dayNumber}`, key: `${faculty} ${day.dayNumber}@${planMark}`, resumable: true, layout: "alone",
    instructions: STAGE_PROMPTS[faculty], task: (rejected) => stageTask(stagePacket(faculty, plan, packets), rejected),
    schema: stageOutputSchemas[faculty], schemaName: `sundaybest_stage_${faculty}`, saved: stageResultSchema, ...LIMITS.stage, attempts: STAGE_ATTEMPTS,
    map: (raw, attempt) => {
      const checks = formationChecks(input, outline, day, attempt, context);
      return { entry: checks.entry(writtenEntry(faculty, raw, plan)), notes: checks.notes };
    },
  });
  const writeClosing = () => run.step({
    kind: "formation", stage: `closing ${day.dayNumber}`, key: `closing ${day.dayNumber}@${planMark}`, resumable: true, layout: "alone",
    instructions: CLOSING_PROMPT, task: (rejected) => stageTask(closingPacket(plan, packets), rejected),
    schema: closingOutputSchema, schemaName: "sundaybest_stage_closing", saved: closingResultSchema, ...LIMITS.stage, attempts: STAGE_ATTEMPTS,
    map: (raw, attempt) => {
      const parsed = closingOutputSchema.safeParse(raw);
      if (!parsed.success) throw new Error(`The closing for day ${day.dayNumber} came back in the wrong shape`);
      const checks = formationChecks(input, outline, day, attempt, context);
      return { closing: checks.closing(parsed.data), notes: checks.notes };
    },
  });
  const [stages, closing] = await Promise.all([Promise.all(FACULTIES.map(writeStage)), writeClosing()]);

  // The day's argument, a line per stage from the masterplan, checked like any other text and never failing the day.
  const final = formationChecks(input, outline, day, { last: true }, context);
  const faculties = stages.map((stage) => stage.entry);
  const argument = final.argument(masterplanArgument(plan));
  return {
    faculties, ending: final.ending(faculties), closing: closing.closing, argument, masterplan: { ...plan, wordBank },
    notes: [...plan.notes, ...stages.flatMap((stage) => stage.notes), ...closing.notes, ...final.notes],
  };
}

