import { z } from "zod";

import {
  apiIdSchema,
  bibleTranslationSchema,
  completedStudyStepsSchema,
  isoDateTimeSchema,
  studyStepSchema,
} from "./common";
import { dayJourneySchema, finishedFacultiesSchema } from "./journey";
import {
  dayReadingSchema,
  planDayProgressSchema,
  prayerContentSchema,
  reflectionPromptSchema,
  scriptureReferenceSchema,
} from "./plans";

const scriptureVerseSchema = z.object({
  number: z.number().int().positive(),
  text: z.string().min(1),
});

const translatedScriptureSchema = scriptureReferenceSchema.extend({
  translation: bibleTranslationSchema,
  verses: z.array(scriptureVerseSchema).min(1),
  /** Whether the licensed provider permits durable on-device caching. */
  cacheAllowed: z.boolean(),
});

/**
 * Scripture SundayBest chose to support the day's teaching ("Dive deeper"). The
 * sermon did not cite it; `connection` says how it ties to the reading.
 */
const supportingScriptureSchema = translatedScriptureSchema
  .omit({ id: true, cacheAllowed: true })
  .extend({ connection: z.string().min(1).max(600) });

/** A verse a stage of the interactive day shows, in the reader's translation. */
const stageVerseSchema = z.object({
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
  /** What the day sets out to do, in a line — the board's day heading. Null for plans made before it. */
  focus: z.string().min(1).max(600).nullable().default(null),
  // Defaulted so study days cached on a device before faculties existed still parse; null for plans made before them.
  journey: dayJourneySchema.nullable().default(null),
  // Each stage's verse in the reader's translation, once each; defaulted for study days cached before it.
  stageVerses: z.array(stageVerseSchema).default([]),
});

export const getStudyDayResponseSchema = z.object({ day: studyDaySchema });

/** A faculty read through to Done: the day's faculties finished now. */
export const finishFacultyResponseSchema = z.object({
  finishedFaculties: finishedFacultiesSchema,
  updatedAt: isoDateTimeSchema,
});

export const completeStudyStepRequestSchema = z
  .object({
    step: studyStepSchema,
  })
  .strict();

export const completeStudyStepResponseSchema = z.object({
  completedSteps: completedStudyStepsSchema,
  updatedAt: isoDateTimeSchema,
});

export const completeStudyDayResponseSchema = z.object({
  completedAt: isoDateTimeSchema,
  planCompletedAt: isoDateTimeSchema.nullable(),
});

export type ApiStudyDay = z.infer<typeof studyDaySchema>;
