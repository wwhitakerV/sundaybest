import { z } from "zod";

/** Shared transport primitives for the real SundayBest API. */
export const apiIdSchema = z.string().uuid();
export const isoDateTimeSchema = z.iso.datetime();
export const isoDateSchema = z.iso.date();
export const localTimeSchema = z.string().regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/);
export const planLengthSchema = z.union([
  z.literal(1),
  z.literal(2),
  z.literal(3),
  z.literal(4),
  z.literal(5),
  z.literal(6),
  z.literal(7),
]);
const weekdaySchema = z.enum(["sun", "mon", "tue", "wed", "thu", "fri", "sat"]);
export const weekdayListSchema = z
  .array(weekdaySchema)
  .min(1)
  .max(7)
  .refine((days) => new Set(days).size === days.length, "Weekdays must be unique");
export const bibleTranslationSchema = z.enum(["NIV", "ESV", "KJV", "NLT", "BSB"]);
export const themePreferenceSchema = z.enum(["system", "light", "dark"]);
export const textSizeSchema = z.enum(["small", "default", "large", "extraLarge"]);
/** The papers the Daily Study is read on, in the reading sheet's order. */
const READING_PAPERS = ["cloud", "cream", "strato", "night"] as const;
/**
 * A paper saved before there were four, read as its nearest: white is Cloud,
 * the warm whites are Cream, and Dusk is Night. So a stored setting, a cached
 * one, or a change queued offline never fails to parse.
 */
const LEGACY_PAPERS = new Map<string, (typeof READING_PAPERS)[number]>([
  ["white", "cloud"],
  ["ivory", "cream"],
  ["sepia", "cream"],
  ["dusk", "night"],
]);
/** The longest a Quick Check's reason is ever written (the plan generator's own limit). */
export const EXPLANATION_MAX = 3000;
/**
 * Why a Quick Check's answer is right, or null. One longer than any plan
 * writes is read as none — that question shows no reason — rather than
 * failing the whole response it came in.
 */
export const explanationSchema = z.preprocess(
  (value) => (typeof value === "string" && value.length > EXPLANATION_MAX ? null : value),
  z.string().nullable(),
);
export const readingPaperSchema = z.preprocess(
  (value) => (typeof value === "string" ? (LEGACY_PAPERS.get(value) ?? value) : value),
  z.enum(READING_PAPERS),
);
export const readingTextOffsetSchema = z.union([
  z.literal(-4),
  z.literal(-2),
  z.literal(0),
  z.literal(2),
  z.literal(4),
  z.literal(6),
  z.literal(8),
]);
export const studyStepSchema = z.enum(["read", "scripture", "reflect", "pray"]);
const STUDY_STEP_ORDER = ["read", "scripture", "reflect", "pray"] as const;
/**
 * The steps of a day done, in the study's order — any of them, in any order
 * they were done (Reflect is optional), but listed in order and each once.
 */
export const completedStudyStepsSchema = z
  .array(studyStepSchema)
  .max(4)
  .superRefine((steps, ctx) => {
    if (new Set(steps).size !== steps.length) {
      ctx.addIssue({ code: "custom", message: "Completed study steps must be unique" });
    }

    const positions = steps.map((step) => STUDY_STEP_ORDER.indexOf(step));
    const inOrder = positions.every(
      (position, index) => index === 0 || position > (positions[index - 1] ?? -1),
    );
    if (!inOrder) {
      ctx.addIssue({ code: "custom", message: "Completed study steps must be in the study's order" });
    }
  });

export const mutationAckSchema = z.object({ ok: z.literal(true) });
