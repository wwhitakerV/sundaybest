import { z } from "zod";

/** The six faculties every interactive day has, in the order the board shows them. */
export const FACULTIES = ["see", "hear", "understand", "do", "speak", "examine"] as const;
export type Faculty = (typeof FACULTIES)[number];

/** What a point of the sermon is: something it teaches, warns, promises, or calls people to do. */
export const POINT_KINDS = ["teaching", "warning", "promise", "call"] as const;

/**
 * One point of the sermon, as the plan step inventories it: its kind, a short
 * statement of it, and where the sermon makes it — the transcript block, and
 * the second it starts in the video — never the caption's words. Every point
 * lands on a day; none is left out. Points kept before their times have none.
 */
export const sermonPointSchema = z.object({
  id: z.string().trim().min(1).max(40),
  kind: z.enum(POINT_KINDS),
  statement: z.string().trim().min(1).max(300),
  /** The transcript block it's made in, from 1 ("b12" is 12), or null when the model pointed at none. */
  block: z.number().int().positive().nullable().default(null),
  /** The second it starts in the video, or null when the transcript has no timing. */
  startSeconds: z.number().int().nonnegative().nullable().default(null),
});

/** A passage the sermon names in a day's part, beyond the day's own: a verse range, or a whole chapter. */
export const referencedPassageSchema = z.object({
  book: z.string().trim().min(1).max(80),
  chapter: z.number().int().min(1).max(150),
  verseStart: z.number().int().min(1).max(176).nullable(),
  verseEnd: z.number().int().min(1).max(176).nullable(),
  reference: z.string().trim().min(1).max(100),
});

/** Longer than any sermon: a bound on a clip's times. */
const MOST_VIDEO_SECONDS = 86_400;

/** A short stretch of the sermon's video to watch: its times, never its words. */
export const sermonMomentSchema = z.object({
  startSeconds: z.number().int().nonnegative().max(MOST_VIDEO_SECONDS),
  endSeconds: z.number().int().positive().max(MOST_VIDEO_SECONDS),
  label: z.string().trim().min(1).max(60),
  /** What to listen for, without giving it away. */
  listenFor: z.string().trim().min(1).max(120),
}).refine((moment) => moment.endSeconds > moment.startSeconds, { path: ["endSeconds"], message: "A moment must end after it starts" });

/** A verse a stage shows, and the words it rests on in each translation that has them exactly. */
export const stageScriptureSchema = z.object({
  reference: z.string().trim().min(1).max(100),
  phraseBSB: z.string().trim().min(1).max(200).nullable(),
  phraseKJV: z.string().trim().min(1).max(200).nullable(),
});

/**
 * Something the sermon names, to tap: its label, the reader's own line (what
 * they're admitting), and the feedback the plan gives the reader who taps it,
 * in short paragraphs separated by blank lines. Plans written before the line
 * have none.
 */
export const stageOptionSchema = z.object({
  label: z.string().trim().min(1).max(40),
  line: z.string().trim().min(1).max(120).nullable().default(null),
  response: z.string().trim().min(1).max(600),
});

/** How a phrase of Understand's verse bears on the day's argument. */
export const PHRASE_RELATIONS = ["supports", "qualifies", "challenges"] as const;

/**
 * A phrase of Understand's verse to tap, in each translation that has it word
 * for word, and its feedback in short paragraphs. Plans written before the
 * example's shape also say how it bears on the teaching; newer ones don't.
 */
export const stagePhraseSchema = z.object({
  phraseBSB: z.string().trim().min(1).max(200).nullable(),
  phraseKJV: z.string().trim().min(1).max(200).nullable(),
  relation: z.enum(PHRASE_RELATIONS).nullable().default(null),
  response: z.string().trim().min(1).max(700),
});

/**
 * One of Do's actions, a short command, and its how-to, shown with it. Plans
 * written before the how-to gave a response after choosing instead.
 */
export const stageActionSchema = z.object({
  action: z.string().trim().min(1).max(200),
  howTo: z.string().trim().min(1).max(200).nullable().default(null),
  response: z.string().trim().min(1).max(300).nullable().default(null),
});

/** Examine's closing for each place the reader says they stand, in short paragraphs: never a score. */
export const examineScaleSchema = z.object({
  notYet: z.string().trim().min(1).max(700),
  beginning: z.string().trim().min(1).max(700),
  practicing: z.string().trim().min(1).max(700),
});

/** The line the reader picks for each place they stand, in their own voice ("I become resentful…"). */
export const examinePositionsSchema = z.object({
  notYet: z.string().trim().min(1).max(120),
  beginning: z.string().trim().min(1).max(120),
  practicing: z.string().trim().min(1).max(120),
});

/**
 * What a faculty asks the reader to do beyond reading: See and Hear's moments,
 * See's options, Hear's steps in the order the preacher made them, Understand's
 * phrases, Do's actions, Speak's sentence starter, Examine's closings, and each
 * stage's verse.
 */
export const facultyStageSchema = z.object({
  moment: sermonMomentSchema.nullable(),
  options: z.array(stageOptionSchema).max(3),
  steps: z.array(z.string().trim().min(1).max(200)).max(4).default([]),
  phrases: z.array(stagePhraseSchema).max(3).default([]),
  choices: z.array(stageActionSchema).max(3),
  starter: z.string().trim().min(1).max(60).nullable(),
  scale: examineScaleSchema.nullable().default(null),
  positions: examinePositionsSchema.nullable().default(null),
  scripture: stageScriptureSchema.nullable(),
});

/**
 * One faculty of a day: a question to the reader, answered from what the
 * sermon teaches at one of the day's points — written in the plan's voice,
 * never a caption quote — with an optional transition and reflection around
 * it. A plan written before the stages has a commitment on each faculty and
 * no stage; one written since has neither commitment nor a null stage.
 */
export const facultyEntrySchema = z.object({
  faculty: z.enum(FACULTIES),
  /** The day's point the answer comes from. */
  pointId: z.string().trim().min(1).max(40),
  transition: z.string().trim().min(1).max(120).nullable(),
  question: z.string().trim().min(1).max(200),
  /** Hear's and Speak's paragraphs, separated by blank lines; the other stages go straight to their question. */
  answer: z.string().trim().min(1).max(900).nullable(),
  reflection: z.string().trim().min(1).max(120).nullable(),
  commitment: z.string().trim().min(1).max(160).nullable(),
  stage: facultyStageSchema.nullable().default(null),
});

/** How a day ends: one line to remember, and tomorrow's question, none on the last day. */
export const dayClosingSchema = z.object({
  line: z.string().trim().min(1).max(200),
  nextQuestion: z.string().trim().min(1).max(200).nullable(),
});

/** The day's argument, one line for each stage, so every stage advances it: never shown to readers. */
const argumentLine = z.string().trim().min(1).max(200);
export const dayArgumentSchema = z.object({ see: argumentLine, hear: argumentLine, understand: argumentLine, do: argumentLine, speak: argumentLine, examine: argumentLine });

/** A point of the day no faculty answers, listed at the day's end by its own statement. */
export const endingPointSchema = z.object({
  pointId: z.string().trim().min(1).max(40),
  statement: z.string().trim().min(1).max(300),
});

/**
 * What a day carries of the whole sermon: its points, the passages the sermon
 * names in its part beyond the day's own, which points each Read section
 * covers, and its six faculties with the points no faculty answers at its end.
 */
export const dayJourneySchema = z.object({
  pointIds: z.array(z.string().trim().min(1).max(40)).min(1).max(60),
  alsoReferenced: z.array(referencedPassageSchema).max(30),
  readingPointIds: z.array(z.array(z.string().trim().min(1).max(40)).max(60)).max(60),
  faculties: z.array(facultyEntrySchema).length(FACULTIES.length),
  ending: z.array(endingPointSchema).max(20),
  closing: dayClosingSchema.nullable().default(null),
  argument: dayArgumentSchema.nullable().default(null),
  /** The masterplan writer's facts for the day, for the review: never shown to readers. */
  masterplan: z.record(z.string(), z.unknown()).nullable().default(null),
});

/** A day's journey as readers get it: everything but its argument and masterplan, which stay on the server. */
export const readerJourneySchema = dayJourneySchema.omit({ argument: true, masterplan: true });

/** The plan's inventory of the sermon: every point it makes, and the voice profile its stages were written in, for the review. */
export const planFormationSchema = z.object({
  points: z.array(sermonPointSchema).min(1).max(60),
  voice: z.record(z.string(), z.unknown()).nullable().default(null),
});

export type SermonPoint = z.infer<typeof sermonPointSchema>;
export type EndingPoint = z.infer<typeof endingPointSchema>;
export type FacultyEntry = z.infer<typeof facultyEntrySchema>;
export type FacultyStage = z.infer<typeof facultyStageSchema>;
export type StageScripture = z.infer<typeof stageScriptureSchema>;
export type SermonMoment = z.infer<typeof sermonMomentSchema>;
export type DayClosing = z.infer<typeof dayClosingSchema>;
export type DayArgument = z.infer<typeof dayArgumentSchema>;
export type StagePhrase = z.infer<typeof stagePhraseSchema>;
export type StageAction = z.infer<typeof stageActionSchema>;
export type DayJourney = z.infer<typeof dayJourneySchema>;
export type ReaderJourney = z.infer<typeof readerJourneySchema>;
export type PlanFormation = z.infer<typeof planFormationSchema>;
