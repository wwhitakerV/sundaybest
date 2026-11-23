import "dotenv/config";

import { and, asc, desc, eq, like } from "drizzle-orm";
import OpenAI from "openai";

import { env } from "../config/env.js";
import { createDatabase } from "../db/client.js";
import { generationSteps, planGenerations, plans, sermonSources, sermonTranscriptSegments } from "../db/schema.js";
import { formatTranscript, normalizeTranscript } from "../generation/transcript.js";
import { writeDayFromMasterplan } from "../generation/write-day.js";
import { createBibleProvider } from "../providers/bible-provider.js";
import { createOpenAiStageCaller } from "../providers/openai-stage-caller.js";
import { generationCheckpoint } from "../worker/step-checkpoint.js";
import { sermonVoice } from "../worker/sermon-voice.js";

/**
 * Development only: writes one day of a plan from the masterplan its last run
 * saved, and prints the day as JSON. `npm run dev:write-day <planId> <day>`.
 * Nothing is published; the day's steps are saved beside the masterplan's.
 */
if (env.NODE_ENV === "production") throw new Error("write-day is for development only");
const [planId, dayArgument] = process.argv.slice(2);
const dayNumber = Number(dayArgument);
if (!planId || !Number.isInteger(dayNumber) || dayNumber < 1) throw new Error("Usage: npm run dev:write-day <planId> <day>");

const connection = createDatabase(env);
const db = connection.db;
try {
  const [plan] = await db.select({ sermonId: plans.sermonId, lengthDays: plans.lengthDays }).from(plans).where(eq(plans.id, planId)).limit(1);
  if (!plan) throw new Error("No such plan");
  const [generation] = await db.select({ id: planGenerations.id, quickCheck: planGenerations.quickCheckEnabled }).from(planGenerations)
    .where(eq(planGenerations.planId, planId)).orderBy(desc(planGenerations.createdAt)).limit(1);
  if (!generation) throw new Error("This plan has no generation");
  const [step] = await db.select({ step: generationSteps.step }).from(generationSteps)
    .where(and(eq(generationSteps.generationId, generation.id), like(generationSteps.step, `masterplan ${dayNumber}@%`))).limit(1);
  if (!step) throw new Error(`No saved masterplan for day ${dayNumber}`);
  const [sermon] = await db.select().from(sermonSources).where(eq(sermonSources.id, plan.sermonId)).limit(1);
  const rows = await db.select().from(sermonTranscriptSegments).where(eq(sermonTranscriptSegments.sermonId, plan.sermonId)).orderBy(asc(sermonTranscriptSegments.sequence));
  const transcriptSegments = normalizeTranscript(rows);
  const input = {
    sermon: { externalId: sermon!.externalId, canonicalUrl: sermon!.canonicalUrl, title: sermon!.title, church: sermon!.churchOrChannel, durationSeconds: sermon!.durationSeconds },
    transcript: formatTranscript(transcriptSegments), transcriptSegments, lengthDays: plan.lengthDays, quickCheckEnabled: generation.quickCheck,
  };
  const call = createOpenAiStageCaller(new OpenAI({ apiKey: env.OPENAI_API_KEY, timeout: env.OPENAI_TIMEOUT_MS, maxRetries: 0 }), env);
  const day = await writeDayFromMasterplan(input, {
    call, bible: createBibleProvider(env), checkpoint: generationCheckpoint(db, generation.id), voice: sermonVoice(db, plan.sermonId),
    report: (event) => { process.stderr.write(`${event.stage}: ${event.outcome}${event.error ? ` (${event.error})` : ""}\n`); },
  }, dayNumber, step.step.split("@")[1]!);
  process.stdout.write(`${JSON.stringify(day, null, 2)}\n`);
} finally {
  await connection.close();
}
