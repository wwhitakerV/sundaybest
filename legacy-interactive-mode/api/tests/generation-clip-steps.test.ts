import assert from "node:assert/strict";
import test from "node:test";
import { linesOf, spokenWords } from "../src/generation/moments.js";
import { mapEdit, mapPicks, mapSentences, type Picks } from "../src/generation/stages/moments.js";
import { sermonWords } from "../src/generation/sermon-quotes.js";
import { generationInput } from "./fixtures/generation.js";

// Twelve sentences, ten seconds each.
const words = spokenWords(Array.from({ length: 12 }, (_, n) => ({ startMs: n * 10_000, endMs: (n + 1) * 10_000, text: `Sentence number${n}.` })));
const lines = linesOf(words, [{ first: 0, last: words.length - 1 }], null);
const sermon = sermonWords(generationInput(1), null);
const clip = (startLine: number, endLine: number) => ({ startLine, endLine, label: "A moment", listenFor: "Listen for what it asks of you." });
const pickOf = (raw: unknown, last = false) => mapPicks(raw, lines, words, sermon, ["John 3"], 1, { last });
const picks: Picks = { see: clip(1, 4), hear: clip(6, 9), notes: [] };
const edited = (see: readonly [number, number], hear: readonly [number, number], reason = "Left.") => ({
  see: { startLine: see[0], endLine: see[1], reason }, hear: { startLine: hear[0], endLine: hear[1], reason },
});
const editOf = (raw: unknown, last = false) => mapEdit(raw, picks, lines, words, 2, 1, { last });

test("two clips that can stand are kept", () => {
  const kept = pickOf({ see: clip(1, 4), hear: clip(6, 9) });
  assert.deepEqual([kept.see?.startLine, kept.hear?.startLine], [1, 6]);
  assert.deepEqual(kept.notes, []);
});

test("a clip too short is picked again, told why", () => {
  assert.throws(() => pickOf({ see: clip(1, 1), hear: clip(6, 9) }), /Day 1's see runs 10 seconds/);
});

test("on the last attempt a clip that can't stand is left out, and the other kept", () => {
  const kept = pickOf({ see: clip(1, 1), hear: clip(6, 9) }, true);
  assert.equal(kept.see, null);
  assert.equal(kept.hear?.startLine, 6);
  assert.match(kept.notes.join(" "), /goes without that clip/);
});

test("clips that overlap are picked again", () => {
  assert.throws(() => pickOf({ see: clip(1, 5), hear: clip(4, 8) }), /overlap/);
});

test("on the last attempt overlapping clips keep see's", () => {
  const kept = pickOf({ see: clip(1, 5), hear: clip(4, 8) }, true);
  assert.equal(kept.see?.startLine, 1);
  assert.equal(kept.hear, null);
});

test("a label naming Scripture the sermon doesn't is picked again", () => {
  assert.throws(() => pickOf({ see: { ...clip(1, 4), label: "Romans 8 and waiting" }, hear: clip(6, 9) }), /names Scripture/);
});

test("clips in the wrong shape are picked again", () => {
  assert.throws(() => pickOf({ see: "first" }), /wrong shape/);
});

test("clips in the wrong shape on the last attempt leave the day without them", () => {
  const kept = pickOf({ see: "first" }, true);
  assert.deepEqual([kept.see, kept.hear], [null, null]);
  assert.match(kept.notes.join(" "), /goes without them/);
});

test("an edit places the clip on the video, with its pad", () => {
  const { see } = editOf(edited([1, 5], [6, 9]));
  assert.deepEqual([see?.startSeconds, see?.endSeconds], [0, 52]);
});

test("an edit keeps the pick's label and what to listen for", () => {
  const { hear } = editOf(edited([1, 4], [6, 9]));
  assert.deepEqual([hear?.label, hear?.listenFor], ["A moment", "Listen for what it asks of you."]);
});

test("an edit's captions are the lines it kept, for the writing step", () => {
  const { see } = editOf(edited([1, 3], [6, 9]));
  assert.equal(see?.captions, "Sentence number0. Sentence number1. Sentence number2.");
});

test("an edit that goes too far from the pick is edited again", () => {
  assert.throws(() => editOf(edited([3, 6], [7, 9])), /start moved 20 seconds later/);
});

test("an edit that goes too far on the last attempt leaves the pick standing, noted", () => {
  // The Day 1 case: an editor must never cost a clip what it was for.
  const { see, notes } = editOf(edited([3, 6], [7, 9]), true);
  assert.equal(see?.startSeconds, 0);
  assert.match(notes.join(" "), /the pick stands/);
});

test("an edit that makes the clips overlap is edited again", () => {
  assert.throws(() => editOf(edited([1, 7], [6, 9])), /overlap/);
});

test("an edit that makes the clips overlap on the last attempt restores both picks", () => {
  const { see, hear } = editOf(edited([1, 7], [6, 9]), true);
  assert.deepEqual([see?.endSeconds, hear?.startSeconds], [42, 50]);
});

test("an edit in the wrong shape on the last attempt leaves the picks standing", () => {
  assert.equal(editOf({ see: "first" }, true).see?.startSeconds, 0);
});

test("a day with one pick places only that one", () => {
  const { see, hear } = mapEdit(edited([1, 4], [6, 9]), { ...picks, hear: null }, lines, words, 2, 1, { last: false });
  assert.ok(see);
  assert.equal(hear, null);
});

test("too few marked sentences are marked again", () => {
  assert.throws(() => mapSentences({ sentenceStarts: [1] }, 900, 1, { last: false }), /Only 1 sentences marked/);
});

test("too few marked sentences are accepted on the last attempt", () => {
  assert.deepEqual(mapSentences({ sentenceStarts: [1] }, 900, 1, { last: true }).sentenceStarts, [1]);
});
