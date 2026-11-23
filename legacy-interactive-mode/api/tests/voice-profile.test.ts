import assert from "node:assert/strict";
import test from "node:test";
import { mapVoiceProfile, type VoiceProfileOutput } from "../src/generation/stages/voice-profile.js";
import { sermonBlocks } from "../src/generation/blocks.js";
import { sermonWords } from "../src/generation/sermon-quotes.js";
import { generationInput } from "./fixtures/generation.js";

const input = generationInput(1);
const blocks = sermonBlocks(input.transcriptSegments ?? input.transcript);
const sermon = sermonWords(input, null);
const firstWords = (block: number, count: number) => blocks[block - 1]!.text.split(" ").slice(0, count).join(" ");

function profile(): VoiceProfileOutput {
  const ruled = { rule: "Short statements; one short line lands each point.", evidenceBlocks: ["b1"] };
  const register = (model: string) => ({ rule: "Says it plainly and turns it on the listener.", evidenceBlocks: ["b1"], model });
  return {
    summary: "Write in short, plain sentences. Name the truth, then turn it on the reader. Keep the warmth of a pastor who expects change.",
    sentences: ruled,
    address: { rule: "Speaks to the listener as you, and to the room as church.", evidenceBlocks: ["b1"] },
    moves: [
      { name: "Story first", steps: ["Tell a modern story", "Read the verse", "Turn it on you"], evidenceBlocks: ["b1"] },
      { name: "Name and warn", steps: ["Name the sin", "Say what it costs"], evidenceBlocks: ["b1"] },
      { name: "Command", steps: ["End on what to do today"], evidenceBlocks: ["b1"] },
    ],
    registers: {
      asks: register("Where has that waiting worn you down this week?"),
      explains: register("Read the verse slowly; every word in it carries weight."),
      warns: register("Leave that habit alone, or it will lead you somewhere you never meant to go."),
      comforts: register("He hasn't forgotten you in the waiting."),
      commands: register("Pick one thing today and obey Him in it."),
    },
    emphasis: [{ conviction: "Trust is learned in waiting, not in comfort.", evidenceBlocks: ["b1"] }],
    vocabulary: [{ text: firstWords(1, 2), block: "b1" }, { text: firstWords(1, 3), block: "b1" }, { text: firstWords(1, 1), block: "b1" }],
    speechToText: [{ spoken: "Repeats a line three times for the room.", write: "Say it once, in a short sentence of its own." }],
    replacements: [
      { insteadOf: "struggle with sin", write: "practice sin", evidenceBlock: "b1" },
      { insteadOf: "journey", write: "walk", evidenceBlock: "b1" },
      { insteadOf: "lean into", write: "obey", evidenceBlock: "b1" },
    ],
  };
}
const map = (raw: unknown, last = false) => mapVoiceProfile(raw, blocks, sermon, { last });

test("a profile whose every rule points at real blocks is kept", () => {
  const kept = map(profile());
  assert.equal(kept.summary, profile().summary);
  assert.deepEqual(kept.notes, []);
});

test("a rule pointing at a block the sermon doesn't have is written again", () => {
  const raw = profile();
  raw.moves[0]!.evidenceBlocks = ["b999"];
  assert.throws(() => map(raw), /move "Story first" points at b999, which the sermon doesn't have/);
});

test("vocabulary the preacher never says in its block is written again", () => {
  const raw = profile();
  raw.vocabulary[0] = { text: "made up words", block: "b1" };
  assert.throws(() => map(raw), /vocabulary "made up words" isn't in b1/);
});

test("vocabulary longer than three words is written again", () => {
  const raw = profile();
  raw.vocabulary[0] = { text: firstWords(1, 5), block: "b1" };
  assert.throws(() => map(raw), /runs over three words/);
});

test("a model sentence that copies the sermon is written again", () => {
  const raw = profile();
  raw.registers.warns.model = blocks[0]!.text;
  assert.throws(() => map(raw), /warns model sentence copies the sermon/);
});

test("too few moves or replacements are written again", () => {
  const raw = profile();
  raw.moves = raw.moves.slice(0, 2);
  assert.throws(() => map(raw), /needs at least 3 moves/);
  const fewer = profile();
  fewer.replacements = fewer.replacements.slice(0, 1);
  assert.throws(() => map(fewer), /needs at least 3 replacements/);
});

test("on the last attempt, what can't stand is dropped and noted, and the rest is kept", () => {
  const raw = profile();
  raw.vocabulary[0] = { text: "made up words", block: "b1" };
  raw.registers.warns.model = blocks[0]!.text;
  const kept = map(raw, true);
  assert.equal(kept.vocabulary.length, 2);
  assert.equal(kept.registers.warns.model, "");
  assert.equal(kept.notes.length, 2);
});

test("a profile in the wrong shape is written again", () => {
  assert.throws(() => map({ summary: "Only this." }), /voice profile came back in the wrong shape/);
});
