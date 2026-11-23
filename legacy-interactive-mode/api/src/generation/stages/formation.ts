import { z } from "zod";

import { AppError } from "../../http/errors.js";
import type { PlanGenerationInput } from "../../providers/plan-generation-provider.js";
import { brokenTextProblem } from "../broken-text.js";
import { framingProblem } from "../framing.js";
import { FACULTIES, dayArgumentSchema, dayClosingSchema, endingPointSchema, facultyEntrySchema, type DayArgument, type DayClosing, type EndingPoint,
  type Faculty, type FacultyEntry, type FacultyStage, type StageAction, type StagePhrase, type StageScripture } from "../journey.js";
import { namedChapters } from "../scripture.js";
import { quoteProblem, sermonWords, withoutQuotes } from "../sermon-quotes.js";
import { fallbackVerse, narrowVerse, placeVerse, stagePhrase, verseText, type DayPassage } from "../stage-scripture.js";
import { SHAPE, actionProblem, firstPersonProblem, paragraphsProblem, positionLineProblem, questionProblem } from "../stage-shape.js";
import { containsExcerpt } from "../transcript.js";
import { describeOutside, outsideWordsByKind, type WordBank } from "../word-bank.js";
import { NO_MOMENTS, type MomentsContent } from "./moments.js";
import type { Outline, OutlineDay } from "./outline.js";

// Structured Outputs supports only plain JSON Schema constraints; the rest is
// checked, and where it can be, put right, in `mapFormation`.
/** One day's argument, six stages and closing, as the model writes them: the argument first, so the stages serve it. */
export const formationOutputSchema = z.object({
  argument: z.object({ see: z.string(), hear: z.string(), understand: z.string(), do: z.string(), speak: z.string(), examine: z.string() }),
  faculties: z.array(z.object({
    faculty: z.enum(FACULTIES),
    pointId: z.string().min(1).max(40),
    question: z.string().min(1).max(200),
    // Paragraphs: Hear's feedback and Speak's reflection; empty on the stages that go straight to their question.
    answer: z.array(z.string().max(300)),
    reflection: z.string().min(1).max(120).nullable(),
    options: z.array(z.object({ label: z.string().min(1).max(40), line: z.string().max(120), feedback: z.array(z.string().max(300)) })),
    steps: z.array(z.object({ text: z.string().min(1).max(200), line: z.number().int() })).max(4),
    phrases: z.array(z.object({ phraseBSB: z.string().max(200).nullable(), phraseKJV: z.string().max(200).nullable(), feedback: z.array(z.string().max(300)) })),
    choices: z.array(z.object({ action: z.string().min(1).max(200), howTo: z.string().max(300) })),
    starter: z.string().min(1).max(60).nullable(),
    scale: z.object(Object.fromEntries((["notYet", "beginning", "practicing"] as const).map((position) =>
      [position, z.object({ line: z.string().max(120), closing: z.array(z.string().max(300)) })])) as Record<Position, z.ZodObject<{ line: z.ZodString; closing: z.ZodArray<z.ZodString> }>>).nullable(),
    verseReference: z.string().min(1).max(100).nullable(),
    phraseBSB: z.string().min(1).max(200).nullable(),
    phraseKJV: z.string().min(1).max(200).nullable(),
  })).min(FACULTIES.length).max(FACULTIES.length),
  closing: z.object({ line: z.string().min(1).max(200), nextQuestion: z.string().min(1).max(200).nullable() }),
});

type Position = "notYet" | "beginning" | "practicing";
const POSITIONS: readonly Position[] = ["notYet", "beginning", "practicing"];

export type FormationOutput = z.infer<typeof formationOutputSchema>;
/** One stage as a writer returns it, before its checks. */
export type WrittenEntry = FormationOutput["faculties"][number];

/** A verified day of faculties, as kept for a re-run. */
export const formationContentSchema = z.object({
  faculties: z.array(facultyEntrySchema).length(FACULTIES.length),
  ending: z.array(endingPointSchema),
  closing: dayClosingSchema,
  argument: dayArgumentSchema.nullable().default(null),
  /** The masterplan the day was written from, when the masterplan writer wrote it: for the review only. */
  masterplan: z.record(z.string(), z.unknown()).nullable().default(null),
  /** What was repaired or let stand, for the review: never shown to readers. */
  notes: z.array(z.string()).default([]),
});

export type FormationContent = z.infer<typeof formationContentSchema>;

/** What a day's stages are written from, beyond its points. */
export interface FormationContext {
  moments: MomentsContent;
  passages: readonly DayPassage[];
  lastDay: boolean;
  /** The preacher's words: when given, no reader-facing word may come from anywhere else but the day's verses and small sentence words. */
  wordBank?: WordBank;
}

/** See's question needs at least this many options to tap; Understand's verse stands with one phrase. */
const FEWEST_OPTIONS = 2;
const FEWEST_PHRASES = 1;
/** The most options, phrases or actions a stage keeps: a model that writes more has the rest dropped, not the day. */
const MOST_PER_STAGE = 3;
/** How many of the preacher's steps Hear asks the reader to put in order. */
const HEAR_STEPS = { least: 3, most: 4 };

/**
 * One day's faculties: its six, put in their order, each a question answered
 * from what the sermon teaches at one of the day's points, in the plan's voice,
 * with what each stage asks of the reader; the day's points no faculty answers,
 * listed at its end by their own statements; and how the day closes. An answer
 * naming another point counts as the day's. Whatever fails a check is written
 * again, told why, and on the last attempt put right or kept, noted. A day
 * without all six faculties, or Do's choices, is written again.
 */
export function mapFormation(raw: unknown, input: PlanGenerationInput, outline: Outline, day: OutlineDay, attempt = { last: false },
  context: FormationContext = { moments: NO_MOMENTS, passages: [], lastDay: false }): FormationContent {
  const parsed = formationOutputSchema.safeParse(raw);
  if (!parsed.success) throw new AppError("INTERNAL", `The faculties for day ${day.dayNumber} came back in the wrong shape`);
  const output = parsed.data;
  const present = new Set(output.faculties.map((entry) => entry.faculty));
  if (present.size !== FACULTIES.length) {
    throw new AppError("INTERNAL", `Day ${day.dayNumber} needs each of ${FACULTIES.join(", ")} once`);
  }
  const checks = formationChecks(input, outline, day, attempt, context);
  const ordered = [...output.faculties].sort((a, b) => FACULTIES.indexOf(a.faculty) - FACULTIES.indexOf(b.faculty));
  const faculties = ordered.map((entry) => checks.entry(entry));
  const closing = checks.closing(output.closing);
  const argument = checks.argument(output.argument);
  return { faculties, ending: checks.ending(faculties), closing, argument, masterplan: null, notes: checks.notes };
}

/** The checks a day's stages are held to, one stage at a time, so a stage written on its own is checked just as the day is. */
export interface FormationChecks {
  entry(written: WrittenEntry): FacultyEntry;
  closing(written: FormationOutput["closing"]): DayClosing;
  argument(written: FormationOutput["argument"]): DayArgument | null;
  ending(faculties: readonly FacultyEntry[]): EndingPoint[];
  /** What was repaired or let stand, for the review. */
  notes: string[];
}

export function formationChecks(input: PlanGenerationInput, outline: Outline, day: OutlineDay, attempt: { last: boolean },
  context: FormationContext): FormationChecks {
  const notes: string[] = [];
  const transcript = input.transcriptSegments ?? input.transcript;
  const sermonText = typeof transcript === "string" ? transcript : transcript.map((segment) => segment.text).join(" ");
  const sermonChapters = namedChapters(sermonText);
  const sermon = sermonWords(input, outline.speakerName);
  const refuse = (problem: string, kept: string) => {
    if (!attempt.last) throw new AppError("INTERNAL", `Day ${day.dayNumber}'s ${problem}`);
    notes.push(`Day ${day.dayNumber}'s ${problem}; ${kept}.`);
  };

  // Taking out quotation marks can't cure a copied run: what still copies the sermon never reaches a reader, nor does broken text,
  // nor, when the day has a word bank, a word the preacher never said.
  let dropped = "can't be used";
  // The stage's own verse adds its words; set as each stage is checked, and empty for the closing.
  let verse = "";
  const cleaned = (text: string, label: string, paragraph = false, readerFacing = true): string | null => {
    const outside = context.wordBank && readerFacing ? describeOutside(outsideWordsByKind(text, context.wordBank, verse)) : "";
    if (outside) {
      const problem = `uses words the preacher never said (${outside})`;
      refuse(`${label} ${problem}`, "it's left out");
      dropped = problem;
      return null;
    }
    const broken = brokenTextProblem(text, { paragraph });
    if (broken) {
      refuse(`${label} ${broken}`, "it's left out");
      dropped = broken;
      return null;
    }
    const problem = framingProblem(text, sermonChapters) ?? quoteProblem(text, sermon);
    if (problem) refuse(`${label} ${problem}`, "the last attempt is put right if it can be");
    const kept = withoutQuotes(text.trim(), sermon).text;
    const copied = quoteProblem(kept, sermon);
    if (!copied) return kept;
    notes.push(`Day ${day.dayNumber}'s ${label} ${copied}; it's left out.`);
    dropped = copied;
    return null;
  };
  const settle = (text: string, label: string): string => {
    const kept = cleaned(text, label);
    if (kept === null) throw new AppError("INTERNAL", `Day ${day.dayNumber}'s ${label} ${dropped}`);
    return kept;
  };
  const settled = (text: string | null, label: string) => (text === null ? null : cleaned(text, label));

  // The format: a part out of it is written again, and on the last attempt kept, noted.
  const shaped = (problem: string | null, label: string) => {
    if (problem) refuse(`${label} ${problem}`, "it's kept");
  };
  // Feedback in short paragraphs, each checked on its own, kept separated by blank lines. One that can't be used takes the feedback with it.
  const paragraphs = (written: readonly string[], count: { least: number; most: number }, label: string): string | null => {
    const kept = written.map((paragraph) => paragraph.trim()).filter(Boolean);
    shaped(paragraphsProblem(kept, count), label);
    const clean = kept.map((paragraph) => cleaned(paragraph, label, true));
    return clean.length > 0 && clean.every((paragraph): paragraph is string => paragraph !== null) ? clean.join("\n\n") : null;
  };
  const question = (text: string, label: string): string => {
    shaped(questionProblem(text), label);
    return settle(text, label);
  };

  const optionsOf = (entry: WrittenEntry): FacultyStage["options"] => {
    if (entry.faculty !== "see") return [];
    const kept = entry.options.slice(0, MOST_PER_STAGE).flatMap((option) => {
      const name = `see option "${option.label.trim()}"`;
      shaped(firstPersonProblem(option.line), `${name} line`);
      const label = cleaned(option.label, "see option");
      const line = option.line.trim() ? cleaned(option.line, `${name} line`) : null;
      const response = paragraphs(option.feedback, SHAPE.paragraphs.see, `${name} feedback`);
      return label !== null && response !== null ? [{ label, line, response }] : [];
    });
    return kept.length < FEWEST_OPTIONS ? [] : kept;
  };

  const choicesOf = (entry: WrittenEntry): StageAction[] => {
    if (entry.faculty !== "do") return [];
    const kept = entry.choices.slice(0, MOST_PER_STAGE).flatMap((choice) => {
      const name = `do choice "${choice.action.trim()}"`;
      shaped(actionProblem(choice.action), name);
      const action = cleaned(choice.action, "do choice");
      if (action === null) return [];
      if (!choice.howTo.trim()) {
        refuse(`${name} has no how-to`, "it's kept without one");
        return [{ action, howTo: null, response: null }];
      }
      return [{ action, howTo: cleaned(choice.howTo, `${name} how-to`, true), response: null }];
    });
    if (kept.length === 0) throw new AppError("INTERNAL", `Day ${day.dayNumber}'s do needs choices`);
    return kept;
  };

  // Hear's steps, in the order the preacher makes them: the lines of the clip they're made on.
  const stepsOf = (entry: WrittenEntry): string[] => {
    const clip = context.moments.hear;
    if (entry.faculty !== "hear" || !clip) return [];
    const held = new Set(clip.lines.map((line) => line.number));
    const lines = entry.steps.map((step) => step.line);
    const problem = entry.steps.length < HEAR_STEPS.least || entry.steps.length > HEAR_STEPS.most ? `hear needs ${HEAR_STEPS.least} to ${HEAR_STEPS.most} steps`
      : lines.find((line) => !held.has(line)) !== undefined ? `hear step on line ${lines.find((line) => !held.has(line))} isn't in the hear clip`
      : null;
    if (problem) {
      refuse(problem, "it goes without steps");
      return [];
    }
    const ordered = [...entry.steps].sort((a, b) => a.line - b.line).map((step) => cleaned(step.text, "hear step"));
    return ordered.every((text): text is string => text !== null) ? ordered : [];
  };

  // Understand's phrases, each kept in the translations that have it word for word.
  const phrasesOf = (entry: WrittenEntry, scripture: StageScripture | null): StagePhrase[] => {
    if (entry.faculty !== "understand" || !scripture) return [];
    const kept = entry.phrases.slice(0, MOST_PER_STAGE).flatMap((phrase) => {
      const [bsb, kjv] = [stagePhrase(phrase.phraseBSB, scripture.reference, context.passages, "BSB"), stagePhrase(phrase.phraseKJV, scripture.reference, context.passages, "KJV")];
      if (bsb === null && kjv === null) {
        refuse(`understand phrase "${phrase.phraseBSB ?? phrase.phraseKJV}" isn't in ${scripture.reference}`, "it's dropped");
        return [];
      }
      const response = paragraphs(phrase.feedback, SHAPE.paragraphs.understand, `understand phrase "${bsb ?? kjv}" feedback`);
      return response === null ? [] : [{ phraseBSB: bsb, phraseKJV: kjv, relation: null, response }];
    });
    return kept.length < FEWEST_PHRASES ? [] : kept;
  };

  // Examine's three places to stand: each the reader's own line, and its closing in short paragraphs.
  const scaleOf = (entry: WrittenEntry): Pick<FacultyStage, "scale" | "positions"> => {
    if (entry.faculty !== "examine") return { scale: null, positions: null };
    const written = entry.scale;
    const closings = written ? POSITIONS.map((position) => written[position].closing.map((paragraph) => paragraph.trim()).filter(Boolean).join("\n\n")) : [];
    if (!written || closings.some((text) => !text) || new Set(closings.map((text) => text.toLowerCase())).size !== 3) {
      throw new AppError("INTERNAL", `Day ${day.dayNumber}'s examine needs three different closings`);
    }
    const scale = Object.fromEntries(POSITIONS.map((position) => {
      const closing = paragraphs(written[position].closing, SHAPE.paragraphs.examine, `examine closing ${position}`);
      if (closing === null) throw new AppError("INTERNAL", `Day ${day.dayNumber}'s examine closing ${position} ${dropped}`);
      return [position, closing];
    })) as Record<Position, string>;
    const lines = POSITIONS.map((position) => {
      shaped(positionLineProblem(written[position].line), `examine position ${position}`);
      return written[position].line.trim() ? cleaned(written[position].line, `examine position ${position}`) : null;
    });
    const positions = lines.every((line): line is string => line !== null) ? { notYet: lines[0]!, beginning: lines[1]!, practicing: lines[2]! } : null;
    return { scale, positions };
  };

  const scriptureOf = (entry: WrittenEntry): StageScripture | null => {
    if (context.passages.length === 0) return null;
    // A range too long is cut to the three verses holding the stage's phrases, rather than written again.
    const written = [entry.phraseBSB, entry.phraseKJV, ...entry.phrases.flatMap((phrase) => [phrase.phraseBSB, phrase.phraseKJV])].filter((text): text is string => Boolean(text));
    const cut = entry.verseReference === null ? null : narrowVerse(entry.verseReference, context.passages, written);
    if (cut) notes.push(`Day ${day.dayNumber}'s ${entry.faculty} verse ${entry.verseReference} is ${cut.count} verses; it shows ${cut.reference}.`);
    const placed = cut ? { reference: cut.reference } : entry.verseReference === null ? { problem: "has no verse" } : placeVerse(entry.verseReference, context.passages);
    const fallback = fallbackVerse(context.passages);
    if (placed.problem) refuse(`${entry.faculty} verse ${placed.problem}`, `it shows ${fallback ?? "no verse"} instead`);
    const reference = placed.reference ?? fallback;
    if (reference === null) return null;
    const phrase = (written: string | null, translation: "BSB" | "KJV") => {
      const kept = stagePhrase(written, reference, context.passages, translation);
      if (written !== null && kept === null) notes.push(`Day ${day.dayNumber}'s ${entry.faculty} ${translation} phrase isn't in ${reference}; it's dropped.`);
      return kept;
    };
    return { reference, phraseBSB: phrase(entry.phraseBSB, "BSB"), phraseKJV: phrase(entry.phraseKJV, "KJV") };
  };

  // Hear's feedback and Speak's reflection, in short paragraphs; the other stages go straight to their question.
  const answerOf = (entry: WrittenEntry): string | null => {
    if (entry.faculty !== "hear" && entry.faculty !== "speak") return null;
    const answer = paragraphs(entry.answer, SHAPE.paragraphs[entry.faculty], `${entry.faculty} answer`);
    if (answer === null) throw new AppError("INTERNAL", `Day ${day.dayNumber}'s ${entry.faculty} answer ${dropped}`);
    return answer;
  };

  const momentOf = (faculty: Faculty): FacultyStage["moment"] => {
    const placed = faculty === "see" ? context.moments.see : faculty === "hear" ? context.moments.hear : null;
    if (!placed) return null;
    const { captions: _captions, lines: _lines, ...moment } = placed;
    return moment;
  };

  return {
    notes,
    entry(entry) {
      const pointId = day.pointIds.includes(entry.pointId.trim()) ? entry.pointId.trim() : (day.pointIds[0] ?? entry.pointId.trim());
      const scripture = scriptureOf(entry);
      verse = scripture ? [verseText(scripture.reference, context.passages, "BSB"), verseText(scripture.reference, context.passages, "KJV")].join(" ") : "";
      if (entry.reflection !== null) shaped(questionProblem(entry.reflection), `${entry.faculty} reflection`);
      return {
        faculty: entry.faculty,
        pointId,
        transition: null,
        question: question(entry.question, `${entry.faculty} question`),
        answer: answerOf(entry),
        reflection: settled(entry.reflection, `${entry.faculty} reflection`),
        commitment: null,
        stage: {
          moment: momentOf(entry.faculty),
          options: optionsOf(entry),
          steps: stepsOf(entry),
          phrases: phrasesOf(entry, scripture),
          choices: choicesOf(entry),
          starter: entry.faculty === "speak" ? settled(entry.starter, "speak starter") : null,
          ...scaleOf(entry),
          scripture,
        },
      };
    },
    closing(written) {
      verse = "";
      if (!context.lastDay && written.nextQuestion !== null) shaped(questionProblem(written.nextQuestion), "next question");
      return closingOf(written, day, context.lastDay, settle, settled, refuse);
    },
    // The argument stays on the server, so the word bank doesn't bind it.
    argument: (written) => argumentOf(written, refuse, (text, label) => cleaned(text, label, false, false)),
    ending(faculties) {
      const answered = new Set(faculties.map((entry) => entry.pointId));
      return outline.points
        .filter((point) => day.pointIds.includes(point.id) && !answered.has(point.id))
        .map((point) => ({ pointId: point.id, statement: point.statement }));
    },
  };
}

/** The longest argument line a day stores. */
const ARGUMENT_LINE = 200;

/**
 * The day's argument, a line for each stage. It stays on the server, but is
 * checked like any other text: a line missing, too long, or copying the sermon
 * is written again, and on the last attempt the day goes without an argument.
 */
function argumentOf(written: FormationOutput["argument"], refuse: (problem: string, kept: string) => void,
  cleaned: (text: string, label: string) => string | null): DayArgument | null {
  const lines: Partial<DayArgument> = {};
  for (const faculty of FACULTIES) {
    const text = written[faculty].trim();
    const problem = !text ? `argument has no line for ${faculty}` : text.length > ARGUMENT_LINE ? `argument line for ${faculty} runs over ${ARGUMENT_LINE} characters` : null;
    if (problem) {
      refuse(problem, "the day goes without one");
      return null;
    }
    const kept = cleaned(text, `argument line for ${faculty}`);
    if (kept === null) return null;
    lines[faculty] = kept;
  }
  return lines as DayArgument;
}

function closingOf(written: FormationOutput["closing"], day: OutlineDay, lastDay: boolean,
  settle: (text: string, label: string) => string, settled: (text: string | null, label: string) => string | null, refuse: (problem: string, kept: string) => void): DayClosing {
  if (containsExcerpt(day.focus, written.line) || containsExcerpt(written.line, day.focus)) refuse("closing line repeats the day's focus", "it's kept");
  return {
    line: settle(written.line, "closing line"),
    nextQuestion: lastDay ? null : settled(written.nextQuestion, "next question"),
  };
}
