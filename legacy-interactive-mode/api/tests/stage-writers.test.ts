import assert from "node:assert/strict";
import test from "node:test";
import { sermonBlocks } from "../src/generation/blocks.js";
import { dayBlocks } from "../src/generation/day-blocks.js";
import type { DayPassage } from "../src/generation/stage-scripture.js";
import { verseText } from "../src/generation/stage-scripture.js";
import { mapMasterplan } from "../src/generation/stages/masterplan.js";
import { mapOutline } from "../src/generation/stages/outline.js";
import { closingPacket, stagePacket, writtenEntry } from "../src/generation/stages/stage-writers.js";
import { sermonWordBank } from "../src/generation/word-bank.js";
import { generationInput, masterplanOutput, outlineOutput, stageOutput } from "./fixtures/generation.js";

const john: DayPassage = {
  reference: "John 3:14-20",
  BSB: [14, 15, 16, 17, 18, 19, 20].map((number) => ({ number, text: `For God so loved the world, verse ${number}.` })),
  KJV: [14, 15, 16, 17, 18, 19, 20].map((number) => ({ number, text: `For God so loved the world, saith verse ${number}.` })),
};
const LINES = [10, 11, 12, 13].map((number) => ({ number, text: `Line ${number} of the clip.` }));
const moment = { startSeconds: 60, endSeconds: 110, label: "A moment", listenFor: "Listen for it.", captions: "Wait with patience.", lines: LINES };
const voice = { summary: "Write plainly.", notes: [] } as never;

function setup() {
  const input = generationInput(1);
  const outline = mapOutline(outlineOutput(1), input);
  const day = outline.days[0]!;
  const blocks = sermonBlocks(input.transcriptSegments ?? input.transcript);
  const moments = { see: moment, hear: moment, notes: [] };
  const plan = mapMasterplan(masterplanOutput(1), { day, points: outline.points, blocks: dayBlocks(day.pointIds, outline.points, blocks.length), moments, passages: [john] }, { last: false });
  return { input, outline, day, blocks, moments, plan, context: { voice, wordBank: sermonWordBank("Wait with patience."), outline, day, tomorrow: null, blocks, moments, passages: [john] } };
}

test("a verse's text is read from the day's passages, in the translation asked for", () => {
  assert.equal(verseText("John 3:16-17", [john], "KJV"), "For God so loved the world, saith verse 16. For God so loved the world, saith verse 17.");
  assert.equal(verseText("Romans 8:1", [john], "BSB"), null);
});

test("Hear's steps keep the masterplan's lines, whatever the writer returns", () => {
  const { plan } = setup();
  const entry = writtenEntry("hear", stageOutput("hear"), plan);
  assert.deepEqual(entry.steps.map((step) => step.line), [10, 11, 12]);
  assert.equal(entry.verseReference, "John 3:16");
});

test("Hear written with a different number of steps than the masterplan is written again", () => {
  const { plan } = setup();
  const raw = stageOutput("hear") as { steps: string[] };
  raw.steps = raw.steps.slice(0, 2);
  assert.throws(() => writtenEntry("hear", raw, plan), /hear needs one step for each of the masterplan's 3/);
});

test("Understand's phrases are the masterplan's, each with the writer's feedback", () => {
  const { plan } = setup();
  const entry = writtenEntry("understand", stageOutput("understand"), plan);
  assert.deepEqual(entry.phrases.map((phrase) => phrase.phraseBSB), ["so loved the world", "verse 16"]);
  assert.equal(entry.phrases[0]!.feedback.length, 2);
});

test("a stage's verse and point come from the masterplan, never the writer", () => {
  const { plan } = setup();
  const entry = writtenEntry("do", stageOutput("do"), plan);
  assert.equal(entry.pointId, "p1");
  assert.equal(entry.verseReference, "John 3:16");
});

test("a stage written in the wrong shape is written again", () => {
  const { plan } = setup();
  assert.throws(() => writtenEntry("see", { question: "Only this?" }, plan), /see stage came back in the wrong shape/);
});

test("a stage's packet carries its verse text, filled in by code, and none of the sermon's own lines", () => {
  const { plan, context } = setup();
  const packet = stagePacket("understand", plan, context) as { stage: { sermon?: unknown; verse: { BSB: string } }; before: { stage: string }; after: { stage: string } };
  assert.equal(packet.stage.sermon, undefined);
  assert.equal(packet.stage.verse.BSB, "For God so loved the world, verse 16.");
  assert.equal(packet.before.stage, "hear");
  assert.equal(packet.after.stage, "do");
});

test("Hear's packet gives each step the words said on its line", () => {
  const { plan, context } = setup();
  const packet = stagePacket("hear", plan, context) as { stage: { steps: Array<{ said: string; line: string }> } };
  assert.equal(packet.stage.steps[0]!.line, "Line 10 of the clip.");
});

test("the first and last stages have nothing before or after them", () => {
  const { plan, context } = setup();
  assert.equal((stagePacket("see", plan, context) as { before: unknown }).before, null);
  assert.equal((stagePacket("examine", plan, context) as { after: unknown }).after, null);
});

test("the closing's packet carries the day's truth and where tomorrow starts", () => {
  const { plan, context } = setup();
  const packet = closingPacket(plan, context) as { truth: string; tomorrow: unknown };
  assert.equal(packet.truth, "Keep waiting, day 1.");
  assert.equal(packet.tomorrow, null);
});
