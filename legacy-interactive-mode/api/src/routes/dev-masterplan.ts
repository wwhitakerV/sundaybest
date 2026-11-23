import { and, asc, desc, eq, like } from "drizzle-orm";
import type { FastifyInstance, FastifyRequest } from "fastify";
import { z } from "zod";

import { apiIdSchema } from "../contracts/common.js";
import type { Database } from "../db/client.js";
import { generationAttempts, generationSteps, planDays, planGenerations, plans, scriptureReferences, sermonTranscriptSegments, sermonVoiceProfiles } from "../db/schema.js";
import { dayJourneySchema, planFormationSchema } from "../generation/journey.js";
import { masterplanDocument, type DocumentDay } from "../generation/masterplan-document.js";
import { masterplanSchema } from "../generation/stages/masterplan.js";
import { outlineSchema } from "../generation/stages/outline.js";
import { unsaidWordsReport } from "../generation/unsaid-report.js";
import { sermonWordBank } from "../generation/word-bank.js";
import { AppError } from "../http/errors.js";
import { parseWithSchema } from "../http/validation.js";

const paramSchema = z.object({ planId: apiIdSchema });

/**
 * The masterplan writer's working, on the development API: a plan's whole
 * masterplan (`/dev/admin/plans/:id/masterplan`), read from its published days
 * or, while it's unfinished or after it failed, from the steps its generation
 * saved; and how far its stage writers strayed from the preacher's words
 * (`/dev/admin/plans/:id/unsaid-words`). Registered with the dev admin, so it
 * answers only the machine itself.
 */
export function registerDevMasterplanRoutes(app: FastifyInstance, db: Database, requireLocal: (request: FastifyRequest) => void): void {
  const planOf = async (planId: string) => {
    const [plan] = await db.select({ id: plans.id, title: plans.title, speakerName: plans.speakerName, sermonId: plans.sermonId, formation: plans.formation })
      .from(plans).where(eq(plans.id, planId)).limit(1);
    if (!plan) throw new AppError("NOT_FOUND", "Plan not found");
    const [generation] = await db.select({ id: planGenerations.id }).from(planGenerations).where(eq(planGenerations.planId, planId))
      .orderBy(desc(planGenerations.createdAt)).limit(1);
    return { plan, generationId: generation?.id ?? null };
  };

  app.get("/dev/admin/plans/:planId/masterplan", async (request) => {
    requireLocal(request);
    const { planId } = parseWithSchema(paramSchema, request.params);
    const { plan, generationId } = await planOf(planId);
    const segments = await db.select({ text: sermonTranscriptSegments.text }).from(sermonTranscriptSegments)
      .where(eq(sermonTranscriptSegments.sermonId, plan.sermonId)).orderBy(asc(sermonTranscriptSegments.sequence));
    const wordBank = sermonWordBank(segments.map((segment) => segment.text).join(" "));
    const steps = generationId ? await db.select({ step: generationSteps.step, output: generationSteps.output }).from(generationSteps)
      .where(eq(generationSteps.generationId, generationId)).orderBy(asc(generationSteps.createdAt)) : [];
    const outline = outlineSchema.safeParse(steps.find((row) => row.step === "plan")?.output);

    if (outline.success) {
      // Unfinished or failed: the outline and each day's masterplan are in the saved steps; the sermon's voice profile in its table.
      const masterplans = new Map<number, unknown>();
      for (const row of steps.filter((one) => one.step.startsWith("masterplan "))) masterplans.set(Number(row.step.split(" ")[1]!.split("@")[0]), row.output);
      const [voice] = await db.select({ profile: sermonVoiceProfiles.profile }).from(sermonVoiceProfiles)
        .where(eq(sermonVoiceProfiles.sermonId, plan.sermonId)).orderBy(desc(sermonVoiceProfiles.createdAt)).limit(1);
      const days: DocumentDay[] = outline.data.days.map((day) => ({ dayNumber: day.dayNumber, title: day.title, passage: day.scripture.reference,
        pointIds: day.pointIds, masterplan: masterplanSchema.safeParse(masterplans.get(day.dayNumber)).data ?? null }));
      return masterplanDocument({ title: plan.title, speakerName: outline.data.speakerName, voice: voice?.profile ?? null, wordBank, points: outline.data.points, days });
    }

    // Published: each day's masterplan is kept with the day, the voice profile with the plan.
    const formation = planFormationSchema.safeParse(plan.formation).data;
    const rows = await db.select({ day: planDays, passage: scriptureReferences.canonicalReference }).from(planDays)
      .innerJoin(scriptureReferences, eq(scriptureReferences.id, planDays.scriptureReferenceId))
      .where(eq(planDays.planId, planId)).orderBy(asc(planDays.dayNumber));
    const days: DocumentDay[] = rows.map(({ day, passage }) => {
      const journey = dayJourneySchema.safeParse(day.journey).data;
      return { dayNumber: day.dayNumber, title: day.readingTitle, passage, pointIds: journey?.pointIds ?? [],
        masterplan: masterplanSchema.safeParse(journey?.masterplan).data ?? null };
    });
    return masterplanDocument({ title: plan.title, speakerName: plan.speakerName, voice: formation?.voice ?? null, wordBank, points: formation?.points ?? [], days });
  });

  app.get("/dev/admin/plans/:planId/unsaid-words", async (request) => {
    requireLocal(request);
    const { planId } = parseWithSchema(paramSchema, request.params);
    const { generationId } = await planOf(planId);
    if (!generationId) return unsaidWordsReport([]);
    const rows = await db.select({ stage: generationAttempts.stage, outcome: generationAttempts.outcome, error: generationAttempts.error })
      .from(generationAttempts).where(and(eq(generationAttempts.generationId, generationId), like(generationAttempts.stage, "% %")))
      .orderBy(asc(generationAttempts.createdAt));
    // Only the stage writers and the closing are held to the word bank.
    return unsaidWordsReport(rows.filter((row) => /^(see|hear|understand|do|speak|examine|closing) \d+$/.test(row.stage)));
  });
}
