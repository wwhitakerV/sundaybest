import { z } from "zod";

import { planStorySchema } from "./plan-story";

import {
  apiIdSchema,
  completedStudyStepsSchema,
  isoDateSchema,
  isoDateTimeSchema,
  planLengthSchema,
} from "./common";
import { sermonSummarySchema } from "./sermons";

const planStatusSchema = z.enum(["ready", "active", "completed", "archived"]);
const planDayStatusSchema = z.enum(["locked", "available", "inProgress", "completed"]);
const quickCheckStatusSchema = z.enum(["notStarted", "inProgress", "completed"]);

/**
 * What a Quick Check covers, told before it's started — never its questions'
 * wording: how many from the sermon and from Scripture, how many are
 * finish-the-verse, and the chapters its Scripture questions cite ("Genesis
 * 16", never a verse).
 */
const quickCheckBreakdownSchema = z.object({
  sermon: z.number().int().nonnegative(),
  scripture: z.number().int().nonnegative(),
  finishTheVerse: z.number().int().nonnegative(),
  scriptureReferences: z.array(z.string().min(1).max(100)).max(50),
});

const quickCheckStandingSchema = z.object({
  id: apiIdSchema,
  status: quickCheckStatusSchema,
  questionCount: z.number().int().nonnegative(),
  answeredCount: z.number().int().nonnegative(),
  correctCount: z.number().int().nonnegative(),
  // Absent from a standing saved, or sent, before standings said what they cover.
  breakdown: quickCheckBreakdownSchema.nullable().optional(),
});

const planProgressSchema = z.object({
  completedDays: z.number().int().nonnegative(),
  currentDayNumber: z.number().int().min(1).max(7).nullable(),
  percentage: z.number().int().min(0).max(100),
});

const planCurrentDaySchema = z.object({
  id: apiIdSchema,
  dayNumber: z.number().int().min(1).max(7),
  title: z.string().min(1).max(300),
  estimatedMinutes: z.number().int().positive(),
  scheduledOn: isoDateSchema.nullable(),
  status: planDayStatusSchema,
  quickCheck: quickCheckStandingSchema.nullable(),
});

export const planSummarySchema = z.object({
  id: apiIdSchema,
  title: z.string().min(1).max(300),
  status: planStatusSchema,
  lengthDays: planLengthSchema,
  estimatedMinutes: z.number().int().positive(),
  quickCheckEnabled: z.boolean(),
  isSample: z.boolean(),
  sermon: sermonSummarySchema,
  progress: planProgressSchema,
  currentDay: planCurrentDaySchema.nullable(),
  startDate: isoDateSchema.nullable(),
  startedAt: isoDateTimeSchema.nullable(),
  completedAt: isoDateTimeSchema.nullable(),
  archivedAt: isoDateTimeSchema.nullable(),
  createdAt: isoDateTimeSchema,
  updatedAt: isoDateTimeSchema,
});

const sermonClipSchema = z.object({
  startSeconds: z.number().nonnegative(),
  endSeconds: z.number().nonnegative().nullable(),
});

/**
 * One Read paragraph: its heading, then its text. A paragraph from a plan
 * written before headings comes with none — its text exactly as written.
 */
const readingParagraphSchema = z.object({
  heading: z.string().min(1).max(80).nullable(),
  content: z.string().min(1),
});

export const dayReadingSchema = z.object({
  title: z.string().min(1).max(300),
  paragraphs: z.array(readingParagraphSchema).min(1),
  sermonClip: sermonClipSchema.nullable(),
});

export const scriptureReferenceSchema = z.object({
  id: apiIdSchema,
  reference: z.string().min(1).max(100),
  book: z.string().min(1).max(80),
  chapter: z.number().int().positive(),
  verseStart: z.number().int().positive(),
  verseEnd: z.number().int().positive(),
});

export const reflectionPromptSchema = z.object({
  id: apiIdSchema,
  order: z.number().int().positive(),
  question: z.string().min(1).max(1000),
});

export const prayerContentSchema = z.object({
  id: apiIdSchema,
  title: z.string().min(1).max(200),
  text: z.string().min(1),
});

export const planDayProgressSchema = z.object({
  status: planDayStatusSchema,
  completedSteps: completedStudyStepsSchema,
  scheduledOn: isoDateSchema.nullable(),
  startedAt: isoDateTimeSchema.nullable(),
  completedAt: isoDateTimeSchema.nullable(),
});

const planDaySummarySchema = z
  .object({
  id: apiIdSchema,
  dayNumber: z.number().int().min(1).max(7),
  estimatedMinutes: z.number().int().positive(),
  /** The day in one short line, under its title. None for a day written, or cached, before it was. */
  summary: z.string().min(1).max(200).nullable().optional(),
  reading: dayReadingSchema,
  scriptureReference: scriptureReferenceSchema,
  /**
   * Every passage the day reads, its own first, then the others the sermon
   * names in its part (ADR 0052). A day cached before it existed reads its own alone.
   */
  scriptureReferences: z.array(scriptureReferenceSchema).min(1).optional(),
  reflectionPrompts: z.array(reflectionPromptSchema),
  prayer: prayerContentSchema,
  quickCheckId: apiIdSchema.nullable(),
  quickCheck: quickCheckStandingSchema.nullable(),
  progress: planDayProgressSchema,
})
  .transform((day) => ({
    ...day,
    summary: day.summary ?? null,
    scriptureReferences: day.scriptureReferences ?? [day.scriptureReference],
  }));

/** A Scripture the sermon names. Verse bounds are null when it names only the chapter. */
const planScriptureCitationSchema = z.object({
  reference: z.string().min(1).max(100),
  book: z.string().min(1).max(80),
  chapter: z.number().int().positive(),
  verseStart: z.number().int().positive().nullable(),
  verseEnd: z.number().int().positive().nullable(),
});

/** Plan Overview's About This Plan section. Null for plans generated before it existed. */
const planAboutSchema = z.object({
  overview: z.array(z.string().min(1)).min(1),
  scripturesReferenced: z.array(planScriptureCitationSchema),
  keyTakeaways: z.array(z.string().min(1)).min(1),
});

/**
 * A plan told back as a story ("What you covered"): a line for each day saying
 * what it added, the plan's big idea, the passage it rests on with its words,
 * and a line to end a finished plan on. Written once the plan is ready.
 */
export const planDetailSchema = planSummarySchema
  .extend({
    about: planAboutSchema.nullable(),
    /**
     * None for a plan whose story isn't written, for one cached before stories
     * existed, and for one that can't be trusted: a story never stops a plan opening.
     */
    story: planStorySchema.nullable().optional().catch(null),
    days: z.array(planDaySummarySchema).min(1).max(7),
  })
  .transform((plan) => ({ ...plan, story: plan.story ?? null }));

export const listPlansResponseSchema = z.object({ plans: z.array(planSummarySchema) });
export const getPlanResponseSchema = z.object({ plan: planDetailSchema });

/**
 * The reader's plans that match a search, best first, each with the text the
 * words were found in (its title, church, or a day's passage or heading).
 */
export const searchPlansResponseSchema = z.object({
  results: z.array(z.object({ plan: planSummarySchema, matched: z.string().min(1).max(300) })),
});

export const createPlanRequestSchema = z
  .object({
    sermonId: apiIdSchema,
    lengthDays: planLengthSchema,
    quickCheckEnabled: z.boolean(),
  })
  .strict();

export const createPlanResponseSchema = z.object({
  planId: apiIdSchema,
  generationId: apiIdSchema,
});

export const startPlanResponseSchema = z.object({ plan: planDetailSchema });
export const archivePlanResponseSchema = z.object({ plan: planSummarySchema });
/** A plan after a reset: back to not started, with its reflection questions' ids for the phone to clear. */
export const resetPlanResponseSchema = z.object({
  plan: planSummarySchema,
  reflectionIds: z.array(apiIdSchema),
});

export type ApiPlanSummary = z.infer<typeof planSummarySchema>;
export type ApiPlanSearchResult = z.infer<typeof searchPlansResponseSchema>["results"][number];
export type ApiPlanDetail = z.infer<typeof planDetailSchema>;
export type ApiPlanAbout = z.infer<typeof planAboutSchema>;
export type ApiPlanDaySummary = z.infer<typeof planDaySummarySchema>;
export type ApiQuickCheckStanding = z.infer<typeof quickCheckStandingSchema>;
export type ApiQuickCheckBreakdown = z.infer<typeof quickCheckBreakdownSchema>;
export type CreatePlanRequest = z.infer<typeof createPlanRequestSchema>;

export type ApiReadingParagraph = z.infer<typeof readingParagraphSchema>;
