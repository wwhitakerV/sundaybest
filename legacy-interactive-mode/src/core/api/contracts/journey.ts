import { z } from "zod";

/** The six faculties every interactive day has, in the order the board shows them. */
export const FACULTIES = ["see", "hear", "understand", "do", "speak", "examine"] as const;
export const facultySchema = z.enum(FACULTIES);
export type Faculty = z.infer<typeof facultySchema>;
/** The faculties of a day the reader has finished, in the board's order, each once. */
export const finishedFacultiesSchema = z.array(facultySchema).max(FACULTIES.length);

const pointIdSchema = z.string().min(1).max(40);
/** The most points a plan can hold (the API's `planFormationSchema`): no list of them runs longer. */
const MOST_POINTS = 60;

/** A passage the sermon names in a day's part, beyond the day's own: a verse range, or a whole chapter. */
const referencedPassageSchema = z.object({
  book: z.string().min(1).max(80),
  chapter: z.number().int().min(1).max(150),
  verseStart: z.number().int().min(1).max(176).nullable(),
  verseEnd: z.number().int().min(1).max(176).nullable(),
  reference: z.string().min(1).max(100),
});

/** Longer than any sermon: a bound on a clip's times. */
const MOST_VIDEO_SECONDS = 86_400;

/** A short stretch of the sermon's video to watch: its times, never its words. */
const sermonMomentSchema = z
  .object({
    startSeconds: z.number().int().nonnegative().max(MOST_VIDEO_SECONDS),
    endSeconds: z.number().int().positive().max(MOST_VIDEO_SECONDS),
    label: z.string().min(1).max(60),
    listenFor: z.string().min(1).max(120),
  })
  .refine((moment) => moment.endSeconds > moment.startSeconds);

/** A verse a stage shows, and the words it rests on in each translation that has them exactly. */
const stageScriptureSchema = z.object({
  reference: z.string().min(1).max(100),
  phraseBSB: z.string().min(1).max(200).nullable(),
  phraseKJV: z.string().min(1).max(200).nullable(),
});

/** A phrase of Understand's verse to tap, in each translation that has it word for word, and what it shows. */
const stagePhraseSchema = z.object({
  phraseBSB: z.string().min(1).max(200).nullable(),
  phraseKJV: z.string().min(1).max(200).nullable(),
  // Only plans written before the example's shape say how a phrase bears on the teaching.
  relation: z.enum(["supports", "qualifies", "challenges"]).nullable().default(null),
  // Short paragraphs, separated by blank lines.
  response: z.string().min(1).max(700),
});

/** One of Do's actions, a short command, and its how-to, shown with it. Older plans have a response instead. */
const stageActionSchema = z.object({
  action: z.string().min(1).max(200),
  howTo: z.string().min(1).max(200).nullable().default(null),
  response: z.string().min(1).max(300).nullable().default(null),
});

/** Examine's closing for each place the reader says they stand: never a score. */
const examineScaleSchema = z.object({
  notYet: z.string().min(1).max(700),
  beginning: z.string().min(1).max(700),
  practicing: z.string().min(1).max(700),
});

/** The line the reader picks for each place they stand, in their own voice. */
const examinePositionsSchema = z.object({
  notYet: z.string().min(1).max(120),
  beginning: z.string().min(1).max(120),
  practicing: z.string().min(1).max(120),
});

/**
 * What a faculty asks the reader to do beyond reading: See and Hear's moments,
 * See's options, Hear's steps in the order the preacher made them, Understand's
 * phrases, Do's actions, Speak's sentence starter, Examine's closings, and each
 * stage's verse.
 */
const facultyStageSchema = z.object({
  moment: sermonMomentSchema.nullable(),
  // Each option's label, the reader's own line (none on older plans), and its feedback in short paragraphs.
  options: z
    .array(
      z.object({
        label: z.string().min(1).max(40),
        line: z.string().min(1).max(120).nullable().default(null),
        response: z.string().min(1).max(600),
      }),
    )
    .max(3),
  steps: z.array(z.string().min(1).max(200)).max(4).default([]),
  phrases: z.array(stagePhraseSchema).max(3).default([]),
  // Plans written before actions had responses saved them as plain text.
  choices: z
    .array(
      z.union([
        stageActionSchema,
        z
          .string()
          .min(1)
          .max(200)
          .transform((action) => ({ action, howTo: null, response: null })),
      ]),
    )
    .max(3),
  starter: z.string().min(1).max(60).nullable(),
  scale: examineScaleSchema.strict().nullable().default(null),
  positions: examinePositionsSchema.nullable().default(null),
  scripture: stageScriptureSchema.nullable(),
});

/**
 * One faculty of a day: a question to the reader, answered from what the
 * sermon teaches at one of the day's points, with an optional transition and
 * reflection around it. A plan written before the stages has a commitment on
 * each faculty and no stage; one written since has a stage and no commitment.
 */
const facultyEntrySchema = z.object({
  faculty: facultySchema,
  pointId: pointIdSchema,
  transition: z.string().min(1).max(120).nullable(),
  question: z.string().min(1).max(200),
  // Hear's and Speak's paragraphs; the other stages go straight to their question.
  answer: z.string().min(1).max(900).nullable(),
  reflection: z.string().min(1).max(120).nullable(),
  commitment: z.string().min(1).max(160).nullable(),
  stage: facultyStageSchema.nullable().default(null),
});

/** A point of the day no faculty answers, listed at the day's end by its own statement. */
const endingPointSchema = z.object({
  pointId: pointIdSchema,
  statement: z.string().min(1).max(300),
});

/**
 * A day's interactive journey: its points, the passages the sermon names in
 * its part beyond the day's own, which points each Read section covers, and
 * its six faculties with the points no faculty answers at its end.
 */
export const dayJourneySchema = z.object({
  pointIds: z.array(pointIdSchema).min(1).max(MOST_POINTS),
  alsoReferenced: z.array(referencedPassageSchema).max(30),
  readingPointIds: z.array(z.array(pointIdSchema).max(MOST_POINTS)).max(MOST_POINTS),
  faculties: z.array(facultyEntrySchema).length(FACULTIES.length),
  ending: z.array(endingPointSchema).max(20),
  /** How the day ends: null for a plan written before the stages. */
  closing: z
    .object({ line: z.string().min(1).max(200), nextQuestion: z.string().min(1).max(200).nullable() })
    .nullable()
    .default(null),
});
