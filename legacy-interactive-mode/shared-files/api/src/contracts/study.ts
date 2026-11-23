import { z } from "zod";

import { readerJourneySchema } from "../generation/journey.js";
import {
  apiIdSchema,
  bibleTranslationSchema,
  completedStudyStepsSchema,
  finishedFacultiesSchema,
  isoDateTimeSchema,
  studyStepSchema,
} from "./common.js";
import {
  dayReadingSchema,
  planDayProgressSchema,
  prayerContentSchema,
  reflectionPromptSchema,
  scriptureReferenceSchema,
} from "./plans.js";

export const scriptureVerseSchema = z.object({
  number: z.number().int().positive(),
  text: z.string().min(1),
});

export const translatedScriptureSchema = scriptureReferenceSchema.extend({
  translation: bibleTranslationSchema,
  verses: z.array(scriptureVerseSchema).min(1),
  /** Whether the licensed provider permits durable on-device caching. */
  cacheAllowed: z.boolean(),
});

/**
 * Scripture SundayBest chose to support the day's teaching ("Dive deeper"). The
 * sermon did not cite it; `connection` says how it ties to the reading.
 */
export const supportingScriptureSchema = translatedScriptureSchema
  .omit({ id: true, cacheAllowed: true })
  .extend({ connection: z.string().min(1).max(600) });

/** A verse a stage of the interactive day shows, in the reader's translation. */
export const stageVerseSchema = z.object({
  reference: z.string().min(1).max(100),
  translation: bibleTranslationSchema,
  verses: z.array(scriptureVerseSchema).min(1),
  /** Whether the licensed provider permits durable on-device caching. */
  cacheAllowed: z.boolean(),
});

export const studyDaySchema = z.object({
  id: apiIdSchema,
  planId: apiIdSchema,
  dayNumber: z.number().int().min(1).max(7),
  reading: dayReadingSchema,
  scripture: translatedScriptureSchema,
  // Defaulted so study days cached on a device before this field existed still parse.
  supportingScriptures: z.array(supportingScriptureSchema).default([]),
  reflectionPrompts: z.array(reflectionPromptSchema),
  prayer: prayerContentSchema,
  quickCheckId: apiIdSchema.nullable(),
  progress: planDayProgressSchema,
  /** What the day sets out to do, in a line (the board's day heading). Null for plans made before it. */
  focus: z.string().min(1).max(600).nullable().default(null),
  /** The day's six faculties, for the interactive board. Null for plans made before them. */
  journey: readerJourneySchema.nullable().default(null),
  /** Each stage's verse in the reader's translation, once each; one that can't be read is left out. */
  stageVerses: z.array(stageVerseSchema).default([]),
});

export const getStudyDayResponseSchema = z.object({ day: studyDaySchema });

export const completeStudyStepRequestSchema = z
  .object({
    step: studyStepSchema,
  })
  .strict();

export const completeStudyStepResponseSchema = z.object({
  completedSteps: completedStudyStepsSchema,
  updatedAt: isoDateTimeSchema,
});

export const finishFacultyResponseSchema = z.object({
  finishedFaculties: finishedFacultiesSchema,
  updatedAt: isoDateTimeSchema,
});

export const completeStudyDayResponseSchema = z.object({
  completedAt: isoDateTimeSchema,
  planCompletedAt: isoDateTimeSchema.nullable(),
});

export type ApiStudyDay = z.infer<typeof studyDaySchema>;
export type ApiSupportingScripture = z.infer<typeof supportingScriptureSchema>;
