import assert from "node:assert/strict";
import test from "node:test";
import { generateStagedPlan } from "../src/generation/pipeline.js";
import { readerTexts, withReaderTexts, writeDayFromMasterplan } from "../src/generation/write-day.js";
import { createBibleProvider } from "../src/providers/bible-provider.js";
import { fakeCaller, generationInput, memoryCheckpoint, memoryVoice, testEnv } from "./fixtures/generation.js";

const bible = createBibleProvider(testEnv());

async function masterplanned() {
  const checkpoint = memoryCheckpoint();
  const voice = memoryVoice();
  const first = fakeCaller();
  await assert.rejects(() => generateStagedPlan(generationInput(2), { call: first.caller, bible, writer: "masterplan", masterplanOnly: true, checkpoint, voice }));
  // The masterplan run's steps are named by what they were written from; the day writer reuses them by that name.
  const mark = [...checkpoint.saved.keys()].find((key) => key.startsWith("masterplan 1@"))!.split("@")[1]!;
  return { checkpoint, voice, mark };
}

test("a day is written from its saved masterplan, reusing the outline, clips, voice profile and masterplan", async () => {
  const { checkpoint, voice, mark } = await masterplanned();
  const { caller, calls } = fakeCaller();
  const day = await writeDayFromMasterplan(generationInput(2), { call: caller, bible, checkpoint, voice }, 1, mark);
  assert.deepEqual(day.faculties.map((entry) => entry.faculty), ["see", "hear", "understand", "do", "speak", "examine"]);
  assert.ok(day.closing.line);
  const stages = calls.map((call) => call.stage);
  assert.equal(stages.some((stage) => /^(plan|voice|masterplan|clips|clip edit)/.test(stage)), false, stages.join(", "));
  assert.equal(stages.some((stage) => / 2$/.test(stage)), false, "only day 1 is written");
});

test("a word outside the bank is repaired in place: the stage is written once, and only its bad text goes to a repair", async () => {
  const { checkpoint, voice, mark } = await masterplanned();
  const { caller, calls, requests } = fakeCaller({ formation: (task) => {
    const stage = task.stage as { name?: string } | undefined;
    // A repair carries the stage's facts too; only the stage writer itself gets the bad answer.
    return stage?.name === "do" && !task.texts ? { question: "Who is my shepherd today?", choices: [
      { action: "Weave a tapestry today.", howTo: "Turn to the Lord in the storm." },
      { action: "Reflect on His love today.", howTo: "Reflect on John chapter three." },
      { action: "Keep trusting the Lord today.", howTo: "Respond to His grace faithfully." }] } : undefined;
  } });
  const day = await writeDayFromMasterplan(generationInput(2), { call: caller, bible, checkpoint, voice }, 1, mark);
  assert.equal(calls.filter((call) => call.stage === "do 1").length, 1);
  assert.equal(calls.filter((call) => call.stage === "repair do 1").length, 1);
  const repair = JSON.parse(requests.find((request) => request.stage === "repair do 1")!.task) as { texts: Array<{ text: string; wordsToReplace: string[] }>; stage: { focus?: string; actions?: unknown[] } };
  assert.deepEqual(repair.texts.map((item) => item.text), ["Weave a tapestry today."]);
  // The repair knows what the stage teaches, so it keeps the meaning while it changes the words.
  assert.ok(repair.stage.focus);
  assert.equal(repair.stage.actions?.length, 3);
  const action = day.faculties.find((entry) => entry.faculty === "do")!.stage!.choices[0]!.action;
  assert.doesNotMatch(action, /weave|tapestry/i);
  assert.deepEqual(day.repairs.map((repaired) => repaired.stage), ["do"]);
});

test("a stage's reader-facing text is every word a reader sees, and only that", () => {
  const entry = { question: "Who?", answer: [], reflection: null, options: [{ label: "L", line: "My line.", feedback: ["One.", "Two."] }],
    steps: [{ text: "Step.", line: 10 }], phrases: [{ phraseBSB: "verse words", phraseKJV: "verse words", feedback: ["Means this."] }],
    choices: [{ action: "Act.", howTo: "How." }], starter: "I keep", scale: null };
  assert.deepEqual(readerTexts(entry).map((item) => item.text), ["Who?", "L", "My line.", "One.", "Two.", "Step.", "Means this.", "Act.", "How.", "I keep"]);
  const replaced = withReaderTexts(entry, new Map([[readerTexts(entry)[7]!.path, "Do it."]])) as typeof entry;
  assert.equal(replaced.choices[0]!.action, "Do it.");
  assert.equal(replaced.phrases[0]!.phraseBSB, "verse words");
});
