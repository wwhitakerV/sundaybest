import assert from "node:assert/strict";
import test from "node:test";
import { sermonBlocks } from "../src/generation/blocks.js";
import { dayBlocks } from "../src/generation/day-blocks.js";
import type { DayPassage } from "../src/generation/stage-scripture.js";
import { mapMasterplan } from "../src/generation/stages/masterplan.js";
import { mapOutline } from "../src/generation/stages/outline.js";
import { generationInput, masterplanOutput, outlineOutput } from "./fixtures/generation.js";

const john: DayPassage = {
  reference: "John 3:14-20",
  BSB: [14, 15, 16, 17, 18, 19, 20].map((number) => ({ number, text: `For God so loved the world, verse ${number}.` })),
  KJV: [14, 15, 16, 17, 18, 19, 20].map((number) => ({ number, text: `For God so loved the world, saith verse ${number}.` })),
};
const LINES = [10, 11, 12, 13].map((number) => ({ number, text: `Line ${number} of the clip.` }));
const moment = { startSeconds: 60, endSeconds: 110, label: "A moment", listenFor: "Listen for it.", captions: "Wait with patience.", lines: LINES };

function setup() {
  const input = generationInput(1);
  const outline = mapOutline(outlineOutput(1), input);
  const day = outline.days[0]!;
  const blocks = dayBlocks(day.pointIds, outline.points, sermonBlocks(input.transcriptSegments ?? input.transcript).length);
  const context = { day, points: outline.points, blocks, moments: { see: moment, hear: moment, notes: [] }, passages: [john] };
  return { map: (raw: unknown, last = false) => mapMasterplan(raw, context, { last }), raw: masterplanOutput(1) };
}

test("a masterplan whose every fact is today's is kept, its verses in canonical form", () => {
  const { map, raw } = setup();
  const plan = map(raw);
  assert.equal(plan.stages.understand.verse!.reference, "John 3:16");
  assert.deepEqual(plan.stages.understand.phrases.map((phrase) => phrase.phraseBSB), ["so loved the world", "verse 16"]);
  assert.deepEqual(plan.stages.hear.steps.map((step) => step.line), [10, 11, 12]);
  assert.deepEqual(plan.notes, []);
});

test("a fact pointing at a block outside today's part of the sermon is written again", () => {
  const { map, raw } = setup();
  raw.stages.see.situations[0]!.block = "b1";
  assert.throws(() => map(raw), /see situation points at b1, which isn't in today's part of the sermon/);
});

test("on the last attempt, a block outside today is dropped and noted", () => {
  const { map, raw } = setup();
  raw.stages.do.sourceBlocks = ["b1", "b3"];
  const plan = map(raw, true);
  assert.deepEqual(plan.stages.do.sourceBlocks, [3]);
  assert.match(plan.notes.join(" "), /do source points at b1/);
});

test("a point that isn't today's is written again", () => {
  const { map, raw } = setup();
  raw.stages.speak.pointId = "p9";
  assert.throws(() => map(raw), /speak point p9 isn't one of today's/);
});

test("a verse range over three verses is cut to the three holding its phrases, noted", () => {
  const { map, raw } = setup();
  raw.stages.understand.verseReference = "John 3:14-20";
  raw.stages.understand.phrases[1] = { ...raw.stages.understand.phrases[1]!, phraseBSB: "verse 19", phraseKJV: "saith verse 19" };
  const plan = map(raw);
  assert.equal(plan.stages.understand.verse!.reference, "John 3:17-19");
  assert.match(plan.notes.join(" "), /understand verse John 3:14-20 is 7 verses; it shows John 3:17-19/);
});

test("a verse outside the day's passages is written again", () => {
  const { map, raw } = setup();
  raw.stages.do.verseReference = "Romans 8:1";
  assert.throws(() => map(raw), /do verse Romans 8:1 isn't in this day's passages/);
});

test("a highlight not in its verse is dropped, noted, without writing the day again", () => {
  const { map, raw } = setup();
  raw.stages.see.highlightBSB = "she took the fruit";
  const plan = map(raw);
  assert.equal(plan.stages.see.verse!.phraseBSB, null);
  assert.match(plan.notes.join(" "), /see BSB highlight isn't in John 3:16/);
});

test("See needs three different situations", () => {
  const { map, raw } = setup();
  raw.stages.see.situations = raw.stages.see.situations.slice(0, 2);
  assert.throws(() => map(raw), /see needs 3 situations/);
  const same = setup();
  same.raw.stages.see.situations[1]!.situation = same.raw.stages.see.situations[0]!.situation;
  assert.throws(() => same.map(same.raw), /see situations repeat each other/);
});

test("Do needs three different actions", () => {
  const { map, raw } = setup();
  raw.stages.do.actions = raw.stages.do.actions.slice(0, 2);
  assert.throws(() => map(raw), /do needs 3 actions/);
});

test("a Hear step on a line the clip doesn't hold is written again", () => {
  const { map, raw } = setup();
  raw.stages.hear.steps[0]!.line = 40;
  assert.throws(() => map(raw), /hear step on line 40 isn't in the hear clip/);
});

test("Hear steps out of the preacher's order are written again", () => {
  const { map, raw } = setup();
  raw.stages.hear.steps.reverse();
  assert.throws(() => map(raw), /hear steps are out of the clip's order/);
});

test("on the last attempt, Hear steps that can't stand leave Hear without steps, noted", () => {
  const { map, raw } = setup();
  raw.stages.hear.steps = raw.stages.hear.steps.slice(0, 2);
  const plan = map(raw, true);
  assert.deepEqual(plan.stages.hear.steps, []);
  assert.match(plan.notes.join(" "), /hear needs 3 to 4 steps/);
});

test("an Understand phrase not in its verse is written again", () => {
  const { map, raw } = setup();
  raw.stages.understand.phrases[0] = { ...raw.stages.understand.phrases[0]!, phraseBSB: "she took the fruit", phraseKJV: "she took the fruit" };
  assert.throws(() => map(raw), /understand phrase "she took the fruit" isn't in John 3:16/);
});

test("a masterplan in the wrong shape is written again", () => {
  const { map } = setup();
  assert.throws(() => map({ centralTeaching: "Only this." }), /masterplan for day 1 came back in the wrong shape/);
});
