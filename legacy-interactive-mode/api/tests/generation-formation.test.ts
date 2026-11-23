import assert from "node:assert/strict";
import test from "node:test";
import { FACULTIES, facultyStageSchema, sermonMomentSchema } from "../src/generation/journey.js";
import { mapOutline } from "../src/generation/stages/outline.js";
import { mapFormation, type FormationContext } from "../src/generation/stages/formation.js";
import { formationTask } from "../src/generation/prompts/formation.js";
import type { DayPassage } from "../src/generation/stage-scripture.js";
import { blockOf, formationOutput, generationInput, outlineOutput, teaching } from "./fixtures/generation.js";
import { sermonWordBank } from "../src/generation/word-bank.js";

const john: DayPassage = {
  reference: "John 3:14-20",
  BSB: [14, 15, 16, 17, 18, 19, 20].map((number) => ({ number, text: `For God so loved the world, verse ${number}.` })),
  KJV: [14, 15, 16, 17, 18, 19, 20].map((number) => ({ number, text: `For God so loved the world, saith verse ${number}.` })),
};
const psalm: DayPassage = {
  reference: "Psalm 23",
  BSB: [1, 2, 3, 4, 5, 6].map((number) => ({ number, text: `The Lord is my shepherd, verse ${number}.` })),
  KJV: [1, 2, 3, 4, 5, 6].map((number) => ({ number, text: `The Lord is my shepherd, verse ${number}.` })),
};
const LINES = [10, 11, 12, 13].map((number) => ({ number, text: `Line ${number} of the clip.` }));
const moment = (captions: string) => ({ startSeconds: 60, endSeconds: 110, label: "A moment", listenFor: "Listen for what the waiting asks of you.", captions, lines: LINES });
const CAPTIONS = "Wait with patience and keep trusting through the storm.";

function setup(lengthDays = 1, context: Partial<FormationContext> = {}) {
  const input = generationInput(lengthDays);
  const outline = mapOutline(outlineOutput(lengthDays), input);
  const full: FormationContext = { moments: { see: moment(CAPTIONS), hear: moment(CAPTIONS), notes: [] }, passages: [john, psalm], lastDay: false, ...context };
  const map = (raw: unknown, dayNumber = 1, last = false) => mapFormation(raw, input, outline, outline.days[dayNumber - 1]!, { last }, full);
  return { map, raw: formationOutput(1) };
}
const stageOf = (day: ReturnType<ReturnType<typeof setup>["map"]>, faculty: (typeof FACULTIES)[number]) => day.faculties.find((entry) => entry.faculty === faculty)!.stage!;

test("a day's six faculties come in their order, each a question answered from the sermon's teaching", () => {
  const { map, raw } = setup();
  const day = map(raw);
  assert.deepEqual(day.faculties.map((entry) => entry.faculty), [...FACULTIES]);
  assert.equal(day.faculties[0]!.pointId, "p1");
  assert.equal(day.faculties[1]!.answer, raw.faculties[1]!.answer.join("\n\n"));
  assert.deepEqual(day.notes, []);
});

test("faculties out of their order are put in order", () => {
  const { map, raw } = setup();
  raw.faculties.reverse();
  assert.deepEqual(map(raw).faculties.map((entry) => entry.faculty), [...FACULTIES]);
});

test("a day missing one of the six is written again", () => {
  const { map, raw } = setup();
  raw.faculties[1]!.faculty = "see";
  assert.throws(() => map(raw), /Day 1 needs each of see, hear, understand, do, speak, examine once/);
});

test("an answer naming a point that isn't the day's counts as the day's", () => {
  const { map, raw } = setup();
  raw.faculties[0]!.pointId = "p9";
  assert.equal(map(raw).faculties[0]!.pointId, "p1");
});

test("a point no faculty answers is listed at the day's end, as its own statement", () => {
  const raw = outlineOutput(1);
  raw.points.push({ id: "p9", kind: "warning", statement: "Do not rush what God is doing.", evidenceBlocks: [blockOf(40)] });
  raw.days[0]!.pointIds.push("p9");
  const input = generationInput(1);
  const outline = mapOutline(raw, input);
  const day = mapFormation(formationOutput(1), input, outline, outline.days[0]!);
  assert.deepEqual(day.ending, [{ pointId: "p9", statement: "Do not rush what God is doing." }]);
});

test("an answer may name the sermon's own passages", () => {
  const { map, raw } = setup();
  raw.faculties[1]!.answer = ["John 3 shows how far God's love goes: He gave His Son.", "Keep trusting Him."];
  assert.equal(map(raw).faculties[1]!.answer, "John 3 shows how far God's love goes: He gave His Son.\n\nKeep trusting Him.");
});

test("an answer naming Scripture the sermon never names is written again, and kept, noted, on the last attempt", () => {
  const { map, raw } = setup();
  raw.faculties[1]!.answer = ["Romans 8 says nothing can separate you from God's love.", "Keep trusting Him."];
  assert.throws(() => map(raw), /Day 1's hear answer names Scripture the sermon doesn't name/);
  assert.match(map(raw, 1, true).notes.join(" "), /hear answer names Scripture/);
});

test("an answer that quotes the sermon is written again, and kept as plain words on the last attempt", () => {
  const { map, raw } = setup();
  raw.faculties[1]!.answer = ["Pastor Test: “When I lost my father I learned to wait on God.” Keep waiting.", "Trust grows slowly."];
  assert.throws(() => map(raw), /Day 1's hear answer quotes the sermon/);
  const day = map(raw, 1, true);
  assert.equal(day.faculties[1]!.answer, "When I lost my father I learned to wait on God. Keep waiting.\n\nTrust grows slowly.");
  assert.match(day.notes.join(" "), /hear answer quotes the sermon/);
});

test("a choice may put a phrase of its own in quotation marks", () => {
  const { map, raw } = setup();
  raw.faculties[3]!.choices[0]!.action = "Say “not yet” to your worry.";
  assert.equal(stageOf(map(raw), "do").choices[0]!.action, "Say “not yet” to your worry.");
});

test("faculties in the wrong shape are written again", () => {
  const { map } = setup();
  assert.throws(() => map({ faculties: [] }), /came back in the wrong shape/);
});

test("new faculties carry no commitment of their own: Do's choices replace them", () => {
  const { map, raw } = setup();
  assert.ok(map(raw).faculties.every((entry) => entry.commitment === null));
});

test("See and Hear carry their moments, and never their captions", () => {
  const { map, raw } = setup();
  const day = map(raw);
  assert.deepEqual(stageOf(day, "see").moment, { startSeconds: 60, endSeconds: 110, label: "A moment", listenFor: "Listen for what the waiting asks of you." });
  assert.ok(stageOf(day, "hear").moment);
  assert.equal(JSON.stringify(day.faculties).includes(CAPTIONS), false);
});

test("the other four stages have no moment", () => {
  const { map, raw } = setup();
  const day = map(raw);
  for (const faculty of ["understand", "do", "speak", "examine"] as const) assert.equal(stageOf(day, faculty).moment, null);
});

test("a stage without its clip stands without one", () => {
  const { map, raw } = setup(1, { moments: { see: null, hear: null, notes: [] } });
  assert.equal(stageOf(map(raw), "see").moment, null);
});

test("options, choices and a starter are kept only on the stages they belong to", () => {
  const { map, raw } = setup();
  raw.faculties[1]!.options = raw.faculties[0]!.options;
  raw.faculties[2]!.choices = raw.faculties[3]!.choices;
  raw.faculties[5]!.starter = "I am";
  const day = map(raw);
  assert.deepEqual(stageOf(day, "hear").options, []);
  assert.deepEqual(stageOf(day, "understand").choices, []);
  assert.equal(stageOf(day, "examine").starter, null);
});

test("See's options keep their responses, without the word they were checked by", () => {
  const { map, raw } = setup();
  assert.deepEqual(stageOf(map(raw), "see").options[0], { label: "Patience", line: "My patience when nothing changes.", response: "Patience is where the sermon starts.\n\nWaiting is how trust grows." });
});

test("an option is kept whatever words it uses, with none of them checked against the clip", () => {
  const { map, raw } = setup();
  raw.faculties[0]!.options[0] = { label: "Wealth", line: "My trust in wealth.", feedback: ["Wealth is not the point.", "Trust God instead."] };
  const day = map(raw);
  assert.deepEqual(stageOf(day, "see").options.map((option) => option.label), ["Wealth", "The storm", "Trusting"]);
  assert.deepEqual(day.notes, []);
});

test("with fewer than two options left, See asks nothing to tap", () => {
  const { map, raw } = setup();
  raw.faculties[0]!.options = raw.faculties[0]!.options.slice(0, 1);
  assert.deepEqual(stageOf(map(raw, 1, true), "see").options, []);
});

test("Do without choices is written again, even on the last attempt", () => {
  const { map, raw } = setup();
  raw.faculties[3]!.choices = [];
  assert.throws(() => map(raw, 1, true), /Day 1's do needs choices/);
});

test("every stage carries its verse, in canonical form", () => {
  const { map, raw } = setup();
  assert.equal(stageOf(map(raw), "understand").scripture!.reference, "John 3:16");
});

test("a verse outside the day's passages is written again", () => {
  const { map, raw } = setup();
  raw.faculties[0]!.verseReference = "Romans 8:1";
  assert.throws(() => map(raw), /Day 1's see verse Romans 8:1 isn't in this day's passages/);
});

test("a verse outside the day's passages falls back to the day's own on the last attempt, noted", () => {
  const { map, raw } = setup();
  raw.faculties[0]!.verseReference = "Romans 8:1";
  const day = map(raw, 1, true);
  assert.equal(stageOf(day, "see").scripture!.reference, "John 3:14-16");
  assert.match(day.notes.join(" "), /see verse Romans 8:1/);
});

test("more than three verses is cut to the three that hold the stage's phrases, noted, without writing the day again", () => {
  const { map, raw } = setup();
  raw.faculties[2]!.verseReference = "John 3:14-20";
  raw.faculties[2]!.phrases[1] = { ...raw.faculties[2]!.phrases[1]!, phraseBSB: "verse 19", phraseKJV: "saith verse 19" };
  const day = map(raw);
  assert.equal(stageOf(day, "understand").scripture!.reference, "John 3:17-19");
  assert.deepEqual(stageOf(day, "understand").phrases.map((phrase) => phrase.phraseBSB), ["so loved the world", "verse 19"]);
  assert.match(day.notes.join(" "), /understand verse John 3:14-20 is 7 verses; it shows John 3:17-19/);
});

test("more than three verses with no phrase to keep is cut to its first three", () => {
  const { map, raw } = setup();
  raw.faculties[0]!.verseReference = "John 3:15-20";
  assert.equal(stageOf(map(raw), "see").scripture!.reference, "John 3:15-17");
});

test("a day whose stages all show the same verse is kept as written", () => {
  const { map, raw } = setup();
  for (const entry of raw.faculties) entry.verseReference = "John 3:16";
  assert.deepEqual(map(raw).faculties.map((entry) => entry.stage?.scripture?.reference), Array(6).fill("John 3:16"));
});

test("a day whose only passage is one verse may show it on every stage", () => {
  const verse: DayPassage = { reference: "John 3:16", BSB: [{ number: 16, text: "For God so loved the world, verse 16." }], KJV: [{ number: 16, text: "For God so loved the world, saith verse 16." }] };
  const { map, raw } = setup(1, { passages: [verse] });
  for (const entry of raw.faculties) entry.verseReference = "John 3:16";
  assert.equal(stageOf(map(raw), "do").scripture!.reference, "John 3:16");
});

test("a stage's verse is none when the day has no readable passage", () => {
  const { map, raw } = setup(1, { passages: [] });
  assert.equal(stageOf(map(raw), "see").scripture, null);
});

test("a phrase word for word in the verse is kept for that translation", () => {
  const { map, raw } = setup();
  raw.faculties[2]!.phraseBSB = "so loved the world";
  raw.faculties[2]!.phraseKJV = "saith verse 16";
  const { scripture } = stageOf(map(raw), "understand");
  assert.deepEqual([scripture!.phraseBSB, scripture!.phraseKJV], ["so loved the world", "saith verse 16"]);
});

test("a made-up phrase is dropped without another attempt, and the verse stands", () => {
  const { map, raw } = setup();
  raw.faculties[2]!.phraseBSB = "she took the fruit";
  const day = map(raw);
  assert.equal(stageOf(day, "understand").scripture!.phraseBSB, null);
  assert.match(day.notes.join(" "), /phrase/);
});

test("a closing that repeats the day's focus is written again", () => {
  const { map, raw } = setup();
  raw.closing.line = "How God's love is shown, emphasis 1.";
  assert.throws(() => map(raw), /closing line repeats the day's focus/);
});

test("the last day has no question for tomorrow", () => {
  const { map, raw } = setup(1, { lastDay: true });
  assert.equal(map(raw).closing.nextQuestion, null);
});

test("a day before the last keeps its question for tomorrow", () => {
  const { map, raw } = setup();
  assert.equal(map(raw).closing.nextQuestion, "What comes after day 1?");
});

test("a transition that comes back anyway never reaches a reader", () => {
  const { map, raw } = setup();
  Object.assign(raw.faculties[1]!, { transition: "And so you listen." });
  assert.equal(map(raw).faculties[1]!.transition, null);
});

test("Do keeps the question it writes", () => {
  const { map, raw } = setup();
  raw.faculties[3]!.question = "Where will you wait today?";
  assert.equal(map(raw).faculties[3]!.question, "Where will you wait today?");
});

test("a Speak question's wording is kept as written", () => {
  const { map, raw } = setup();
  raw.faculties[4]!.question = "How would you say this in your own words?";
  assert.equal(map(raw).faculties[4]!.question, "How would you say this in your own words?");
});

// Two of the sermon's lines in a row: a run copied word for word, which taking out quotation marks can't cure.
const copied = `${teaching(1)} ${teaching(2)}`;

test("a required text that still copies the sermon on the last attempt fails, and never reaches a reader", () => {
  const { map, raw } = setup();
  raw.faculties[1]!.answer = [copied, "Trust grows slowly."];
  assert.throws(() => map(raw, 1, true), /hear answer copies the sermon/);
});

test("an optional text that still copies the sermon on the last attempt is left out, noted", () => {
  const { map, raw } = setup();
  raw.faculties[1]!.reflection = copied.slice(0, 120);
  const day = map(raw, 1, true);
  assert.equal(day.faculties[1]!.reflection, null);
  assert.match(day.notes.join(" "), /hear reflection copies the sermon/);
});

test("an option that still copies the sermon on the last attempt is dropped", () => {
  const { map, raw } = setup();
  raw.faculties[0]!.options[0]!.feedback = [copied, "Stay steady."];
  assert.deepEqual(stageOf(map(raw, 1, true), "see").options.map((option) => option.label), ["The storm", "Trusting"]);
});

test("a choice that still copies the sermon on the last attempt is dropped", () => {
  const { map, raw } = setup();
  raw.faculties[3]!.choices[0]!.action = copied;
  assert.equal(stageOf(map(raw, 1, true), "do").choices.length, 2);
});

test("a Do whose choices all copy the sermon on the last attempt fails", () => {
  const { map, raw } = setup();
  raw.faculties[3]!.choices = [{ action: copied, howTo: "It copies the sermon." }];
  assert.throws(() => map(raw, 1, true), /Day 1's do needs choices/);
});

test("a closing line that still copies the sermon on the last attempt fails", () => {
  const { map, raw } = setup();
  raw.closing.line = copied;
  assert.throws(() => map(raw, 1, true), /closing line copies the sermon/);
});

test("a question for tomorrow that still copies the sermon on the last attempt is left out", () => {
  const { map, raw } = setup();
  raw.closing.nextQuestion = copied;
  assert.equal(map(raw, 1, true).closing.nextQuestion, null);
});

test("a moment that ends before it starts is refused", () => {
  assert.equal(sermonMomentSchema.safeParse({ startSeconds: 90, endSeconds: 60, label: "A", listenFor: "B" }).success, false);
});

test("the interactive day's task gives the sermon's own words, never another step's wording", () => {
  const input = generationInput(2);
  const outline = mapOutline(outlineOutput(2), input);
  const [day, tomorrow] = [outline.days[0]!, outline.days[1]!];
  const task = JSON.parse(formationTask(input, outline, day, tomorrow, { see: moment(CAPTIONS), hear: null, notes: [] }, [john], []));
  const point = outline.points.find((entry) => entry.id === day.pointIds[0])!;
  assert.deepEqual(task.day.points, [{ id: point.id, kind: point.kind, block: `b${point.block}` }]);
  assert.deepEqual(task.moments.see, { captions: CAPTIONS });
  assert.equal(task.day.focus, undefined);
  assert.equal(task.day.title, undefined);
  assert.deepEqual(task.tomorrow, { blocks: outline.points.filter((entry) => tomorrow.pointIds.includes(entry.id)).map((entry) => `b${entry.block}`) });
});

test("a day carries its argument: one line for each stage, written first", () => {
  const { map, raw } = setup();
  assert.deepEqual(map(raw).argument, raw.argument);
});

test("an argument missing a stage's line is written again", () => {
  const { map, raw } = setup();
  raw.argument.hear = " ";
  assert.throws(() => map(raw), /argument has no line for hear/);
});

test("Hear's steps come in the order the preacher made them", () => {
  const { map, raw } = setup();
  assert.deepEqual(stageOf(map(raw), "hear").steps, ["Waiting begins before anything changes.", "Patience keeps you there.", "Trust is tested when it costs you."]);
});

test("a step the Hear clip doesn't hold is written again, and the steps go on the last attempt", () => {
  const { map, raw } = setup();
  raw.faculties[1]!.steps[0]!.line = 40;
  assert.throws(() => map(raw), /hear step on line 40 isn't in the hear clip/);
  const day = map(raw, 1, true);
  assert.deepEqual(stageOf(day, "hear").steps, []);
  assert.match(day.notes.join(" "), /hear step on line 40/);
});

test("steps on the same line are kept, in the order they were written", () => {
  const { map, raw } = setup();
  raw.faculties[1]!.steps[0]!.line = raw.faculties[1]!.steps[2]!.line;
  const day = map(raw);
  assert.deepEqual(stageOf(day, "hear").steps, ["Waiting begins before anything changes.", "Trust is tested when it costs you.", "Patience keeps you there."]);
  assert.deepEqual(day.notes, []);
});

test("fewer than three steps are written again", () => {
  const { map, raw } = setup();
  raw.faculties[1]!.steps = raw.faculties[1]!.steps.slice(0, 2);
  assert.throws(() => map(raw), /hear needs 3 to 4 steps/);
});

test("Hear without its clip has no steps to put in order", () => {
  const { map, raw } = setup(1, { moments: { see: moment(CAPTIONS), hear: null, notes: [] } });
  assert.deepEqual(stageOf(map(raw), "hear").steps, []);
});

test("Understand's phrases keep how each one bears on the teaching", () => {
  const { map, raw } = setup();
  assert.deepEqual(stageOf(map(raw), "understand").phrases, [
    { phraseBSB: "so loved the world", phraseKJV: "so loved the world", relation: null, response: "Love is why waiting is worth it.\n\nGod gave His Son for you.\n\nWait for Him with hope." },
    { phraseBSB: "verse 16", phraseKJV: "saith verse 16", relation: null, response: "This is where the promise is made.\n\nYou can hold Him to it.\n\nTrust His word today." },
  ]);
});

test("a phrase in neither translation of the verse is written again", () => {
  const { map, raw } = setup();
  raw.faculties[2]!.phrases[0] = { ...raw.faculties[2]!.phrases[0]!, phraseBSB: "she took the fruit", phraseKJV: "she took the fruit" };
  assert.throws(() => map(raw), /understand phrase "she took the fruit" isn't in John 3:16/);
});

test("Understand keeps a single phrase left on the last attempt", () => {
  const { map, raw } = setup();
  raw.faculties[2]!.phrases[0] = { ...raw.faculties[2]!.phrases[0]!, phraseBSB: "she took the fruit", phraseKJV: "she took the fruit" };
  assert.deepEqual(stageOf(map(raw, 1, true), "understand").phrases.map((phrase) => phrase.phraseBSB), ["verse 16"]);
});

test("a phrase found in only one translation is kept for that one", () => {
  const { map, raw } = setup();
  raw.faculties[2]!.phrases[1]!.phraseKJV = "saith the Lord";
  assert.equal(stageOf(map(raw), "understand").phrases[1]!.phraseKJV, null);
});

test("Do's actions keep their how-to", () => {
  const { map, raw } = setup();
  assert.deepEqual(stageOf(map(raw), "do").choices[1], { action: "Write down God's patience.", howTo: "Write one sentence before bed.", response: null });
});

test("an action without a how-to is written again, and kept without one on the last attempt", () => {
  const { map, raw } = setup();
  raw.faculties[3]!.choices[1]!.howTo = "";
  assert.throws(() => map(raw), /do choice "Write down God's patience\." has no how-to/);
  assert.equal(stageOf(map(raw, 1, true), "do").choices[1]!.howTo, null);
});

test("Examine carries each position's line and its closing", () => {
  const { map, raw } = setup();
  const examine = stageOf(map(raw), "examine");
  assert.deepEqual(examine.positions, { notYet: "I keep worrying instead of waiting.", beginning: "I'm learning to wait without worry.", practicing: "I wait for God with growing trust." });
  assert.equal(examine.scale!.notYet, "Start with one small wait today.\n\nGod is patient with you too.");
});

test("Examine without three different closings is written again, even on the last attempt", () => {
  const { map, raw } = setup();
  raw.faculties[5]!.scale!.beginning.closing = [...raw.faculties[5]!.scale!.notYet.closing];
  assert.throws(() => map(raw, 1, true), /examine needs three different closings/);
});

test("steps, phrases and a scale are kept only on their own stages", () => {
  const { map, raw } = setup();
  raw.faculties[0]!.steps = raw.faculties[1]!.steps;
  raw.faculties[0]!.phrases = raw.faculties[2]!.phrases;
  raw.faculties[0]!.scale = raw.faculties[5]!.scale;
  const see = stageOf(map(raw), "see");
  assert.deepEqual([see.steps, see.phrases, see.scale], [[], [], null]);
});

test("the interactive day's task gives Hear's clip as numbered lines, so its steps can say where each one is made", () => {
  const input = generationInput(1);
  const outline = mapOutline(outlineOutput(1), input);
  const task = JSON.parse(formationTask(input, outline, outline.days[0]!, null, { see: null, hear: moment(CAPTIONS), notes: [] }, [john], []));
  assert.deepEqual(task.moments.hear, { lines: LINES });
});

test("a stage saved with Do's actions as plain text no longer reads, so its day is sent without a journey", () => {
  assert.equal(facultyStageSchema.safeParse({ moment: null, options: [], choices: ["Write it down."], starter: null, scripture: null }).success, false);
});

test("an argument line longer than a day can store is written again", () => {
  const { map, raw } = setup();
  raw.argument.see = "Notice ".repeat(40);
  assert.throws(() => map(raw), /argument line for see runs over 200 characters/);
});

test("an argument line that copies the sermon is written again", () => {
  const { map, raw } = setup();
  raw.argument.hear = `${teaching(1)} ${teaching(2)}`.slice(0, 190);
  assert.throws(() => map(raw), /argument line for hear copies the sermon/);
});

test("a fourth option is dropped, keeping the first three", () => {
  const { map, raw } = setup();
  raw.faculties[0]!.options.push({ label: "Keep going", line: "My will to keep going.", feedback: ["Keeping on is what trust looks like.", "Take the next step."] });
  assert.deepEqual(stageOf(map(raw), "see").options.map((option) => option.label), ["Patience", "The storm", "Trusting"]);
});

test("a fourth phrase is dropped, keeping the first three", () => {
  const { map, raw } = setup();
  const extra = (phrase: string) => ({ phraseBSB: phrase, phraseKJV: phrase, feedback: [`${phrase} matters here.`, "It is for you.", "Hold on to it."] });
  raw.faculties[2]!.phrases.push(extra("For God"), extra("God so loved"));
  assert.equal(stageOf(map(raw), "understand").phrases.length, 3);
});

test("a fourth action is dropped, keeping the first three", () => {
  const { map, raw } = setup();
  raw.faculties[3]!.choices.push({ action: "Pray before you sleep.", howTo: "Pray for one minute." });
  assert.equal(stageOf(map(raw), "do").choices.length, 3);
});

test("See's options keep their label, the reader's own line, and feedback in short paragraphs", () => {
  const { map, raw } = setup();
  assert.deepEqual(stageOf(map(raw), "see").options[0], { label: "Patience", line: "My patience when nothing changes.", response: "Patience is where the sermon starts.\n\nWaiting is how trust grows." });
});

test("See, Understand, Do and Examine go straight to their question, with no intro", () => {
  const { map, raw } = setup();
  const day = map(raw);
  assert.deepEqual(day.faculties.map((entry) => entry.answer === null), [true, false, true, true, false, true]);
});

test("an option's line not in the reader's own voice is written again", () => {
  const { map, raw } = setup();
  raw.faculties[0]!.options[0]!.line = "Patience when nothing changes.";
  assert.throws(() => map(raw), /see option "Patience" line isn't in the reader's own voice/);
});

test("an option's feedback may be one short paragraph", () => {
  const { map, raw } = setup();
  raw.faculties[0]!.options[0]!.feedback = ["Patience is where the sermon starts."];
  assert.equal(stageOf(map(raw), "see").options[0]!.response, "Patience is where the sermon starts.");
});

test("an option with no feedback is written again", () => {
  const { map, raw } = setup();
  raw.faculties[0]!.options[0]!.feedback = [];
  assert.throws(() => map(raw), /see option "Patience" feedback needs 1 to 4 paragraphs/);
});

test("two options with the same feedback are kept as written", () => {
  const { map, raw } = setup();
  raw.faculties[0]!.options[1]!.feedback = [...raw.faculties[0]!.options[0]!.feedback];
  assert.equal(stageOf(map(raw), "see").options.length, 3);
});

test("a question that asks two things is written again", () => {
  const { map, raw } = setup();
  raw.faculties[5]!.question = "Where are you proud? And why?";
  assert.throws(() => map(raw), /examine question asks more than one question/);
});

test("the writing's voice isn't judged: narration and contrasts are kept as written", () => {
  const { map, raw } = setup();
  raw.faculties[1]!.answer = ["The verse shows a progression from desire to action.", "Keep trusting Him."];
  raw.faculties[0]!.options[0]!.feedback = ["Patience is a choice rather than a feeling.", "Waiting is how trust grows."];
  const day = map(raw);
  assert.equal(day.faculties[1]!.answer, "The verse shows a progression from desire to action.\n\nKeep trusting Him.");
  assert.equal(stageOf(day, "see").options[0]!.response, "Patience is a choice rather than a feeling.\n\nWaiting is how trust grows.");
});

test("long writing is kept: only counts are checked", () => {
  const { map, raw } = setup();
  raw.faculties[5]!.question = `Where ${"really ".repeat(14)}are you?`;
  raw.faculties[3]!.choices[0]!.howTo = "Wait. ".repeat(40).trim();
  assert.equal(map(raw).faculties[5]!.question, `Where ${"really ".repeat(14)}are you?`);
});

test("Hear's feedback may be one short paragraph", () => {
  const { map, raw } = setup();
  raw.faculties[1]!.answer = ["Waiting begins before anything changes."];
  assert.equal(map(raw).faculties[1]!.answer, "Waiting begins before anything changes.");
});

test("a Do action that isn't a command is written again", () => {
  const { map, raw } = setup();
  raw.faculties[3]!.choices[0]!.action = "You could wait today.";
  assert.throws(() => map(raw), /do choice "You could wait today\." doesn't start with a verb/);
});

test("an Examine position that doesn't start with I is written again", () => {
  const { map, raw } = setup();
  raw.faculties[5]!.scale!.notYet.line = "My worry wins most days.";
  assert.throws(() => map(raw), /examine position notYet doesn't start with "I"/);
});

test("a part out of shape on the last attempt is kept, noted", () => {
  const { map, raw } = setup();
  raw.faculties[5]!.question = "Where are you proud? And why?";
  const day = map(raw, 1, true);
  assert.equal(day.faculties[5]!.question, "Where are you proud? And why?");
  assert.match(day.notes.join(" "), /examine question asks more than one question/);
});

test("Understand's feedback may be two short paragraphs, as in the example", () => {
  const { map, raw } = setup();
  raw.faculties[2]!.phrases[0]!.feedback = ["Jesus calls you to humble yourself.", "Follow him. There's no shame in taking the lower place."];
  assert.equal(stageOf(map(raw), "understand").phrases.length, 2);
});

test("Speak's reflection may be two short paragraphs", () => {
  const { map, raw } = setup();
  raw.faculties[4]!.answer = ["You can serve others while still wanting their admiration.", "Seek his approval above the praise of others."];
  assert.equal(map(raw).faculties[4]!.answer, "You can serve others while still wanting their admiration.\n\nSeek his approval above the praise of others.");
});

test("See's feedback may run to four short sentences", () => {
  const { map, raw } = setup();
  raw.faculties[0]!.options[0]!.feedback = ["Patience is where the sermon starts.", "Waiting is how trust grows.", "Stay with it.", "God is not late."];
  assert.equal(stageOf(map(raw), "see").options.length, 3);
});

test("a paragraph cut off mid-sentence is written again", () => {
  const { map, raw } = setup();
  raw.faculties[4]!.answer = ["Speak honestly before God, and let your conduct", "Keep going today."];
  assert.throws(() => map(raw), /Day 1's speak answer stops mid-sentence/);
});

test("a piece of JSON left in a stage's text is written again", () => {
  const { map, raw } = setup();
  raw.faculties[0]!.options[0]!.feedback = ["Patience is where the sermon starts.", "Waiting is how trust grows. reflection:null,"];
  assert.throws(() => map(raw), /see option "Patience" feedback has a piece of JSON in it/);
});

test("broken text on the last attempt never reaches a reader", () => {
  const { map, raw } = setup();
  raw.faculties[4]!.answer = ["Waiting is how trust grows. reflection:null,", "Keep going today."];
  assert.throws(() => map(raw, 1, true), /speak answer/);
});

const bankOf = (text: string) => sermonWordBank(text);

test("with a word bank, reader-facing text using a word the preacher never said is written again, naming the words", () => {
  // Every word the fixture already writes is in the bank; only the two slipped in are not.
  const { map, raw } = setup(1, { wordBank: bankOf(JSON.stringify(formationOutput(1))) });
  raw.faculties[0]!.options[0]!.feedback = ["Patience is a tapestry woven in the storm.", "Keep trusting."];
  assert.throws(() => map(raw), /see option "Patience" feedback uses words the preacher never said \(nouns: tapestry; verbs: woven\)/);
});

test("on the last attempt, optional text with an unsaid word is left out, and required text fails", () => {
  const { map, raw } = setup(1, { wordBank: bankOf(`${CAPTIONS} ${teaching(1)}`) });
  raw.faculties[1]!.reflection = "Where is your tapestry?";
  assert.throws(() => map(raw, 1, true), /uses words the preacher never said/);
});

test("the day's argument, which readers never see, isn't held to the word bank", () => {
  const { map, raw } = setup(1, { wordBank: bankOf("Wait.") });
  raw.argument.see = "A tapestry of waiting.";
  assert.throws(() => map(raw), (error: Error) => !/argument line for see uses words/.test(error.message));
});
