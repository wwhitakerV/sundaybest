import type { MasterplanOutput } from "../../src/generation/stages/masterplan.js";
import type { PlanGenerationInput } from "../../src/providers/plan-generation-provider.js";
import type { StageCaller, StageKind, StageRequest } from "../../src/generation/pipeline.js";
import type { DayOutput } from "../../src/generation/stages/day.js";
import type { FormationOutput } from "../../src/generation/stages/formation.js";
import { FACULTIES } from "../../src/generation/journey.js";
import type { OutlineOutput, SermonInventory } from "../../src/generation/stages/outline.js";
import type { QuizOutput, QuizOutputQuestion } from "../../src/generation/stages/quiz.js";
import { formatTranscript } from "../../src/generation/transcript.js";
import { parseEnv } from "../../src/config/env-schema.js";

export const sourceQuote = "Turn to John chapter three verse sixteen. God loved the world and gave His Son.";
/** Read aloud, as a sermon does, so the transcript teaches from Scripture: three chapters named, two verses read. */
const scriptureReading = "For God so loved the world that He gave His one and only Son, that everyone who believes in Him shall not perish. "
  + "Psalm 23 says the Lord is my shepherd; I shall not want. And Ephesians 2: it is by grace you have been saved through faith.";
/** Taught one by one after the reading, so every day has six of the sermon's own lines for its faculties. */
const teachings = Array.from({ length: 48 }, (_, index) => `Teaching ${index + 1} says wait with patience and keep trusting through the storm.`);
/** The sermon's `n`th teaching, from 1. */
export const teaching = (n: number): string => teachings[n - 1]!;
/** Each teaching is said on its own, 13 seconds apart from a minute in: its own block of the transcript. */
const TEACHING_GAP_MS = 13_000;
/** The transcript block the `n`th teaching is in ("b3" for the first: after the reading's two). */
export const blockOf = (n: number): string => `b${n + 2}`;
/** The second the `n`th teaching starts. */
export const teachingStart = (n: number): number => 60 + ((n - 1) * TEACHING_GAP_MS) / 1000;

export function generationInput(lengthDays = 1, quickCheckEnabled = false): PlanGenerationInput {
  const transcriptSegments = [{ startMs: 0, endMs: 30_000, text: sourceQuote },
    { startMs: 30_000, endMs: 60_000, text: "Reflect on that love and respond faithfully today. " + scriptureReading },
    ...teachings.map((text, index) => ({ startMs: 60_000 + index * TEACHING_GAP_MS, endMs: 60_000 + (index + 1) * TEACHING_GAP_MS, text }))];
  return { sermon: { externalId: "5fVA7C24eI4", canonicalUrl: "https://www.youtube.com/watch?v=5fVA7C24eI4", title: "God's love", church: "Test", durationSeconds: 60 + (teachings.length * TEACHING_GAP_MS) / 1000 },
    transcriptSegments, transcript: formatTranscript(transcriptSegments), lengthDays, quickCheckEnabled };
}

/**
 * The plan step: each day studies its own verse of the chapter the sermon
 * names and makes one of its points; the first also carries the other chapters
 * the sermon names.
 */
export function outlineOutput(lengthDays = 1): OutlineOutput {
  return {
    speakerName: null,
    points: Array.from({ length: lengthDays }, (_, index) => ({
      id: `p${index + 1}`, kind: "teaching" as const, statement: `Wait with patience, point ${index + 1}.`, evidenceBlocks: [blockOf(index * 6 + 1)],
    })),
    about: {
      overview: ["  This plan studies how God's love is shown in giving His Son.  "],
      keyTakeaways: ["God's love is demonstrated in giving His Son.", "Love calls for a faithful response today."],
      scripturesReferenced: [{ book: "John", chapter: 3, verseStart: 16, verseEnd: 16, reference: "John 3:16", evidenceQuote: sourceQuote }],
    },
    days: Array.from({ length: lengthDays }, (_, index) => ({
      dayNumber: index + 1,
      title: `Love, day ${index + 1}`,
      focus: `How God's love is shown, emphasis ${index + 1}.`,
      scripture: { book: "John", chapter: 3, verseStart: 16 + index, verseEnd: 16 + index, reference: `John 3:${16 + index}` },
      pointIds: [`p${index + 1}`],
      alsoReferenced: index > 0 ? [] : [
        { book: "Psalm", chapter: 23, verseStart: null, verseEnd: null, reference: "Psalm 23" },
        { book: "Ephesians", chapter: 2, verseStart: null, verseEnd: null, reference: "Ephesians 2" },
      ],
    })),
  };
}

/** The day step for one day. */
export function dayOutput(dayNumber = 1): DayOutput {
  return {
    readingParagraphs: [{
      heading: "Love That Gives",
      content: `God's love is demonstrated in giving His Son. Study emphasis ${dayNumber}.`,
      pointIds: [`p${dayNumber}`],
    }],
    reflections: [`How will you respond today, considering emphasis ${dayNumber}?`],
    prayer: { title: "Prayer", text: "Lord, help me respond to Your love. Amen." },
  };
}

/** The faculties step for one day: its six, each a question answered from the day's point, with what each stage asks of the reader. */
export function formationOutput(dayNumber = 1, hearLines: readonly number[] = [10, 11, 12], verse?: UnderstandVerse): FormationOutput {
  const [first, second, third] = hearLines;
  // Understand's phrases come from the verse it was given, when it was given one; three words of it from `at`.
  const words = (text: string, at: number) => text.split(" ").slice(at, at + 3).join(" ");
  const [one, two] = verse ? [[words(verse.BSB, 0), words(verse.KJV, 0)], [words(verse.BSB, 3), words(verse.KJV, 3)]]
    : [["so loved the world", "so loved the world"], ["verse 16", "saith verse 16"]];
  return {
    argument: { see: "Notice where the waiting is hard.", hear: "Hear why patience holds.", understand: "Find it in John 3.",
      do: "Practise one patient act.", speak: "Say what it asks of you.", examine: "Ask where you stand." },
    faculties: FACULTIES.map((faculty, index) => ({
      faculty,
      pointId: `p${dayNumber}`,
      question: `What does ${faculty} ask of you on day ${dayNumber}?`,
      // Only Hear and Speak write paragraphs of their own; the other stages go straight to the question.
      answer: faculty === "hear" || faculty === "speak"
        ? [`Wait with patience and keep trusting through the storm, as ${faculty} learns on day ${dayNumber}.`, "Trust grows slowly in hard seasons.", "Keep going today."] : [],
      reflection: null,
      options: faculty === "see" ? [
        { label: "Patience", line: "My patience when nothing changes.", feedback: ["Patience is where the sermon starts.", "Waiting is how trust grows."] },
        { label: "The storm", line: "My fear when the storm comes.", feedback: ["The storm is where trust is learned.", "Stay steady and pray."] },
        { label: "Trusting", line: "How I trust God in the wait.", feedback: ["Trusting is what the waiting asks of you.", "Lean on Him today."] },
      ] : [],
      // On the first three lines of Hear's clip, coming back out of order, as the model may write them.
      steps: faculty === "hear" ? [{ text: "Trust is tested when it costs you.", line: third! }, { text: "Waiting begins before anything changes.", line: first! },
        { text: "Patience keeps you there.", line: second! }] : [],
      phrases: faculty === "understand" ? [
        { phraseBSB: one![0]!, phraseKJV: one![1]!, feedback: ["Love is why waiting is worth it.", "God gave His Son for you.", "Wait for Him with hope."] },
        { phraseBSB: two![0]!, phraseKJV: two![1]!, feedback: ["This is where the promise is made.", "You can hold Him to it.", "Trust His word today."] },
      ] : [],
      choices: faculty === "do" ? [
        { action: `Wait through the storm today, day ${dayNumber}.`, howTo: "Pray once before you react." },
        { action: "Write down God's patience.", howTo: "Write one sentence before bed." },
        { action: "Tell a friend what you trust God for.", howTo: "Send them a short message today." },
      ] : [],
      starter: faculty === "speak" ? "I am waiting because" : null,
      scale: faculty === "examine" ? {
        notYet: { line: "I keep worrying instead of waiting.", closing: ["Start with one small wait today.", "God is patient with you too."] },
        beginning: { line: "I'm learning to wait without worry.", closing: ["Keep going; it is taking root.", "He is faithful while you wait."] },
        practicing: { line: "I wait for God with growing trust.", closing: ["Stay with it, and help someone else wait.", "He sees every quiet act of trust."] },
      } : null,
      // Day 1 also names Psalm 23, so its stages can show different verses; a later day has one verse.
      verseReference: dayNumber === 1 && index % 2 === 1 ? `Psalm 23:${index}` : `John 3:${15 + dayNumber}`,
      phraseBSB: null,
      phraseKJV: null,
    })),
    closing: { line: `Keep waiting, day ${dayNumber}.`, nextQuestion: `What comes after day ${dayNumber}?` },
  };
}

/** The clip steps for one day: the last six lines it was given, three for each, left as they are by the editor. */
export function picksOutput(lines: readonly string[]) {
  const numberOf = (line: string | undefined) => Number(/^\[(\d+)/.exec(line ?? "")?.[1] ?? 0);
  const at = (back: number) => numberOf(lines[lines.length - back]);
  return {
    see: { startLine: at(6), endLine: at(4), label: "Waiting with patience", listenFor: "Listen for what the waiting asks of you." },
    hear: { startLine: at(3), endLine: at(1), label: "Trusting through the storm", listenFor: "Listen for where trust is learned." },
  };
}

/** The sentence step: a sentence every twelve words, whichever they are. */
export function sentencesOutput(words: string) {
  return { sentenceStarts: words.split(" ").filter((_, index) => index % 12 === 0).map((word) => Number(word.split(":")[0])) };
}

type PickedTask = { clips: { see: { startLine: number; endLine: number } | null; hear: { startLine: number; endLine: number } | null } };
export function editOutput(task: PickedTask) {
  const same = (clip: { startLine: number; endLine: number } | null) => ({ startLine: clip?.startLine ?? 1, endLine: clip?.endLine ?? 1, reason: "Left as it was." });
  return { see: same(task.clips.see), hear: same(task.clips.hear) };
}

export const QUICK_CHECK_QUESTIONS = 7;

export function sermonQuestion(dayNumber: number, question: number): QuizOutputQuestion {
  return {
    kind: "multipleChoice", source: "sermon",
    prompt: `In day ${dayNumber}, question ${question}: how was love demonstrated in this teaching?`,
    explanation: "The teaching points to God's giving His Son.", evidenceQuote: sourceQuote,
    choices: [{ text: "Giving His Son", correct: true }, { text: "Seeking praise", correct: false },
      { text: "Demanding wealth", correct: false }, { text: "Avoiding sacrifice", correct: false }],
    verse: null,
  };
}

/** Finish John 3:16, which reads differently in the BSB ("eternal life") and the KJV ("everlasting life"). */
export function finishTheVerseQuestion(): QuizOutputQuestion {
  return {
    kind: "finishTheVerse", source: "scripture", prompt: null, evidenceQuote: null, choices: null,
    explanation: "The verse ends with the life God gives to everyone who believes.",
    verse: {
      number: 16,
      BSB: { answer: "eternal life", distractors: ["a long life", "great reward", "earthly peace"] },
      KJV: { answer: "everlasting life", distractors: ["a long life", "great reward", "earthly peace"] },
    },
  };
}

/** The quiz step for one day: seven sermon questions. */
export function quizOutput(dayNumber = 1): QuizOutput {
  return {
    title: `Day ${dayNumber} Quick Check`,
    questions: Array.from({ length: QUICK_CHECK_QUESTIONS }, (_, index) => sermonQuestion(dayNumber, index + 1)),
  };
}

/**
 * A model that answers each step from these fixtures, or from `handlers`.
 * Each task names its day, so a handler can vary its answer by day.
 */
/** A step's task as the fake model reads it. */
export type FakeTask = { request?: { lengthDays: number }; day?: { dayNumber: number }; [field: string]: unknown };

export function fakeCaller(handlers: Partial<Record<StageKind, (task: FakeTask, call: number) => unknown>> = {}) {
  const calls: Array<{ kind: StageKind; stage: string }> = [];
  const requests: StageRequest[] = [];
  const caller: StageCaller = async (request) => {
    calls.push({ kind: request.kind, stage: request.stage });
    requests.push(request);
    const task = JSON.parse(request.task) as FakeTask;
    const count = calls.filter((call) => call.stage === request.stage).length;
    const handler = handlers[request.kind];
    const fallback = request.schemaName === "sundaybest_plan_days" ? { days: outlineOutput(task.request?.lengthDays ?? 1).days }
      : request.kind === "outline" ? outlineOutput(task.request?.lengthDays ?? 1)
      : request.schemaName === "sundaybest_clip_pick" ? picksOutput(task.lines as string[])
      : request.schemaName === "sundaybest_clip_edit" ? editOutput(task as unknown as PickedTask)
      : request.schemaName === "sundaybest_sentences" ? sentencesOutput(task.words as string)
      : request.schemaName === "sundaybest_voice" ? voiceOutput()
      : request.schemaName === "sundaybest_masterplan" ? masterplanOutput(task.day?.dayNumber ?? 1, hearLinesOf(task), understandVerseOf(task))
      : request.schemaName === "sundaybest_repair" ? repairOutput(task)
      : request.schemaName.startsWith("sundaybest_stage_") ? stageOutput(request.schemaName.replace("sundaybest_stage_", ""), task.day?.dayNumber ?? 1, countsOf(task))
      : request.kind === "formation" ? formationOutput(task.day?.dayNumber ?? 1, hearLinesOf(task), understandVerseOf(task))
      : request.kind === "day" ? dayOutput(task.day?.dayNumber ?? 1) : quizOutput(task.day?.dayNumber ?? 1);
    // A handler that returns nothing lets the fixture answer.
    const output = handler?.(task, count) ?? fallback;
    return {
      content: typeof output === "string" ? output : JSON.stringify(output),
      finishReason: "stop", refusal: null, model: "test-model",
      usage: { promptTokens: 100, cachedTokens: 64, completionTokens: 50, reasoningTokens: 10 },
    };
  };
  return { caller, calls, requests };
}

export const metadata = { version: "test-1", promptVersion: "test-1", provider: "openai", model: "test-model" };
export function testEnv(extra: NodeJS.ProcessEnv = {}) {
  return parseEnv({ NODE_ENV: "test", DATABASE_URL: "postgres://test:test@localhost/test", JWT_SECRET: "x".repeat(40),
    APP_ATTEST_TEAM_ID: "TEST", APP_ATTEST_BUNDLE_ID: "com.test.sundaybest", OPENAI_API_KEY: "test-key", ...extra });
}

/** Accepted steps kept in memory, as the worker keeps them in `generation_steps`. */
export function memoryCheckpoint() {
  const saved = new Map<string, unknown>();
  return { saved, load: async (key: string) => saved.get(key) ?? null, save: async (key: string, output: unknown) => { saved.set(key, output); } };
}

/** A sermon's kept points in memory, as the worker keeps them in `sermon_inventories`. */
export function memoryInventory() {
  const store: { saved: SermonInventory | null; load: () => Promise<unknown>; save: (inventory: SermonInventory) => Promise<void> } = {
    saved: null,
    load: async () => store.saved,
    save: async (inventory) => { store.saved = inventory; },
  };
  return store;
}

/** The numbers of the lines of Hear's clip a faculties task gives, for the steps the fake model writes on them. */
export function hearLinesOf(task: FakeTask): number[] | undefined {
  const moments = task.moments as { hear?: { lines?: ReadonlyArray<{ number: number }> } | null } | undefined;
  const lines = moments?.hear?.lines?.map((line) => line.number);
  return lines && lines.length >= 3 ? lines : undefined;
}

/** The text of the verse Understand shows, in each translation. */
export type UnderstandVerse = { BSB: string; KJV: string };

/** The verse the fake model points Understand at (John 3, verse 15 + the day's number), as a faculties task gives it. */
export function understandVerseOf(task: FakeTask): UnderstandVerse | undefined {
  const number = 15 + (task.day?.dayNumber ?? 1);
  const passages = (task.passages ?? []) as ReadonlyArray<{ reference: string; BSB: Array<{ number: number; text: string }>; KJV: Array<{ number: number; text: string }> }>;
  const passage = passages.find((entry) => entry.reference.startsWith("John 3") && entry.BSB.some((verse) => verse.number === number));
  const [bsb, kjv] = [passage?.BSB.find((verse) => verse.number === number), passage?.KJV.find((verse) => verse.number === number)];
  return bsb && kjv ? { BSB: bsb.text, KJV: kjv.text } : undefined;
}

/** The masterplan for one day: its facts, every one pointing at the day's own block, Hear's steps on the clip's lines, Understand's phrases from its verse. */
export function masterplanOutput(dayNumber = 1, hearLines: readonly number[] = [10, 11, 12], verse?: UnderstandVerse): MasterplanOutput {
  const block = blockOf((dayNumber - 1) * 6 + 1);
  const words = (text: string, at: number) => text.split(" ").slice(at, at + 3).join(" ");
  const [one, two] = verse ? [[words(verse.BSB, 0), words(verse.KJV, 0)], [words(verse.BSB, 3), words(verse.KJV, 3)]]
    : [["so loved the world", "so loved the world"], ["verse 16", "saith verse 16"]];
  const base = (focus: string) => ({ pointId: `p${dayNumber}`, focus, sourceBlocks: [block], verseReference: `John 3:${15 + dayNumber}`, highlightBSB: null, highlightKJV: null });
  const said = ["Waiting begins before anything changes.", "Patience keeps you there.", "Trust is tested when it costs you."];
  return {
    centralTeaching: `Trust is learned in the waiting, day ${dayNumber}.`,
    argument: [{ pointId: `p${dayNumber}`, statement: "Waiting comes before change.", block }, { pointId: `p${dayNumber}`, statement: "Patience holds you there.", block }],
    stages: {
      see: { ...base("Notice where the waiting is hard."), situations: [
        { situation: "Waiting when nothing changes.", block }, { situation: "Fear when the storm comes.", block }, { situation: "Trusting God in the wait.", block }] },
      hear: { ...base("Hear why patience holds."), steps: hearLines.slice(0, 3).map((line, index) => ({ line, whatIsSaid: said[index]! })),
        reflectionFocus: { statement: "Where patience is tested.", block } },
      understand: { ...base("Find it in John 3."), phrases: [
        { phraseBSB: one![0]!, phraseKJV: one![1]!, howSermonUsesIt: "Love is why waiting is worth it.", block },
        { phraseBSB: two![0]!, phraseKJV: two![1]!, howSermonUsesIt: "This is where the promise is made.", block }] },
      do: { ...base("Practise one patient act."), actions: [
        { action: "Wait through the storm today.", block }, { action: "Write down God's patience.", block }, { action: "Tell a friend what you trust God for.", block }] },
      speak: { ...base("Say what it asks of you."), conviction: { statement: "Waiting is obedience.", block } },
      examine: { ...base("Ask where you stand."), practice: { statement: "Waiting without worry.", block } },
    },
    closing: { truth: { statement: `Keep waiting, day ${dayNumber}.`, block } },
  };
}

/**
 * One stage writer's answer, matching the masterplan fixture: as many Hear steps and Understand phrases as it gives,
 * and every word one the fixture sermon says, exactly as it says it.
 */
export function stageOutput(faculty: string, _dayNumber = 1, counts: { steps?: number | undefined; phrases?: number | undefined } = {}): unknown {
  switch (faculty) {
    case "see": return { question: "Who is my shepherd today?", options: [
      { label: "Patience", line: "I wait with patience.", feedback: ["I wait with patience in the storm.", "God loved the world."] },
      { label: "The storm", line: "I keep trusting in the storm.", feedback: ["The Lord is my shepherd.", "Keep trusting Him today."] },
      { label: "Trusting", line: "I keep trusting the Lord.", feedback: ["It is by grace you have been saved.", "Respond to His love faithfully."] }] };
    case "hear": return { question: "Who gave His Son for the world?",
      steps: ["Wait with patience.", "Keep trusting God.", "Respond to His love.", "Turn to the Lord."].slice(0, counts.steps ?? 3),
      answer: ["God so loved the world.", "Keep trusting Him in the storm today."], reflection: "Who is my shepherd in the storm?" };
    case "understand": return { question: "Who loved the world?", phrases: [
      { feedback: ["God loved the world.", "Respond to His love today."] }, { feedback: ["He gave His Son.", "Keep trusting Him."] },
      { feedback: ["Everyone who believes shall not perish.", "Wait with patience today."] }].slice(0, counts.phrases ?? 2) };
    case "do": return { question: "Who is my shepherd in the storm?", choices: [
      { action: "Wait with patience today.", howTo: "Turn to the Lord in the storm." },
      { action: "Reflect on His love today.", howTo: "Reflect on John chapter three." },
      { action: "Keep trusting the Lord today.", howTo: "Respond to His grace faithfully." }] };
    case "speak": return { question: "Who is my shepherd today?", answer: ["God loved you and gave His Son.", "Respond to His love faithfully today."],
      starter: "I keep trusting" };
    case "examine": return { question: "Who is my shepherd in the storm today?", scale: {
      notYet: { line: "I want to wait, not today.", closing: ["Turn to the Lord today.", "He is my shepherd."] },
      beginning: { line: "I keep trusting God in the storm.", closing: ["Keep trusting Him.", "His love is my faith."] },
      practicing: { line: "I wait with patience for the Lord.", closing: ["Keep faith in the storm.", "Reflect on His grace today."] } } };
    default: return { line: "Keep trusting the Lord in the storm.", nextQuestion: "Who is my shepherd today?" };
  }
}

/** A voice profile whose every rule points at the sermon's first block, and whose vocabulary is words said there. */
export function voiceOutput(): unknown {
  const words = sourceQuote.split(" ");
  const ruled = { rule: "Short statements; one short line lands each point.", evidenceBlocks: ["b1"] };
  const register = (model: string) => ({ rule: "Says it plainly and turns it on the listener.", evidenceBlocks: ["b1"], model });
  return {
    summary: "Write in short, plain sentences. Name the truth, then turn it on the reader.",
    sentences: ruled, address: { rule: "Speaks to the listener as you.", evidenceBlocks: ["b1"] },
    moves: ["Story first", "Name and warn", "Command"].map((name) => ({ name, steps: ["Say it", "Turn it on you"], evidenceBlocks: ["b1"] })),
    registers: { asks: register("Where has the waiting worn you down?"), explains: register("Read the verse slowly."), warns: register("Leave that habit alone today."),
      comforts: register("He hasn't forgotten you."), commands: register("Pick one thing and obey Him in it.") },
    emphasis: [{ conviction: "Trust is learned in waiting.", evidenceBlocks: ["b1"] }],
    vocabulary: [{ text: words.slice(0, 2).join(" "), block: "b1" }],
    speechToText: [{ spoken: "Repeats a line for the room.", write: "Say it once." }],
    replacements: [{ insteadOf: "struggle with sin", write: "practice sin", evidenceBlock: "b1" }, { insteadOf: "journey", write: "walk", evidenceBlock: "b1" },
      { insteadOf: "lean into", write: "obey", evidenceBlock: "b1" }],
  };
}

/** A sermon's voice profile in memory, as the worker keeps it in `sermon_voice_profiles`. */
export function memoryVoice() {
  const store: { saved: unknown; load: () => Promise<unknown>; save: (profile: unknown) => Promise<void> } = {
    saved: null, load: async () => store.saved, save: async (profile) => { store.saved = profile; },
  };
  return store;
}

/** How many Hear steps and Understand phrases a stage task's masterplan gives, so the fake writer answers each. */
function countsOf(task: FakeTask): { steps?: number | undefined; phrases?: number | undefined } {
  const stage = task.stage as { steps?: unknown[]; phrases?: unknown[] } | undefined;
  return { steps: stage?.steps?.length, phrases: stage?.phrases?.length };
}

/** The repair step: each text with its outside words swapped for "faith", a word the fixture sermon says. */
function repairOutput(task: FakeTask): unknown {
  const texts = (task.texts ?? []) as Array<{ id: string; text: string; wordsToReplace: string[] }>;
  return { texts: texts.map((item) => ({ id: item.id, text: item.wordsToReplace.reduce((text, word) =>
    text.replace(new RegExp(`\\b${word}\\b`, "gi"), "faith"), item.text) })) };
}
