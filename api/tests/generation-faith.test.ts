import assert from "node:assert/strict";
import test from "node:test";
import type { StageCaller, StageResponse } from "../src/generation/pipeline.js";
import { judgeFaith } from "../src/generation/faith/judge-faith.js";
import { sampleTranscript, SAMPLE_WORDS } from "../src/generation/faith/sample-transcript.js";

const VIDEO = { title: "Faith Over Fear | Pastor Mike", church: "Grace Church" };

function answering(content: unknown, finishReason = "stop"): StageCaller {
  return async () => ({
    content: JSON.stringify(content), refusal: null, finishReason, model: "test",
    usage: { promptTokens: 1, cachedTokens: 0, completionTokens: 1, reasoningTokens: 0 },
  }) satisfies StageResponse;
}

const words = (count: number, word: string) => Array.from({ length: count }, () => word).join(" ");

test("a short transcript is sampled whole", () => {
  assert.equal(sampleTranscript("Jesus is Lord and he rose again."), "Jesus is Lord and he rose again.");
});

test("a long transcript is sampled from its opening, middle and end", () => {
  const sample = sampleTranscript(`${words(4000, "opening")} ${words(4000, "middle")} ${words(4000, "ending")}`);
  assert.match(sample, /^opening/);
  assert.match(sample, /middle/);
  assert.match(sample, /ending$/);
});

test("a long transcript's sample stays within its word budget", () => {
  const sample = sampleTranscript(words(20_000, "word"));
  assert.ok(sample.split(/\s+/).filter((w) => w !== "…").length <= SAMPLE_WORDS);
});

test("a clear not-Christian answer is the verdict", async () => {
  assert.equal(await judgeFaith(answering({ verdict: "notChristian", reason: "A lecture against the faith." }), VIDEO, "words"), "notChristian");
});

test("a Christian answer is the verdict", async () => {
  assert.equal(await judgeFaith(answering({ verdict: "christian", reason: "Preaching from Romans." }), VIDEO, "words"), "christian");
});

test("an unsure answer lets the sermon through as unsure", async () => {
  assert.equal(await judgeFaith(answering({ verdict: "unsure", reason: "Hard to tell." }), VIDEO, "words"), "unsure");
});

test("a call that fails is unsure, never a refusal", async () => {
  const failing: StageCaller = async () => { throw new Error("OpenAI is down"); };
  assert.equal(await judgeFaith(failing, VIDEO, "words"), "unsure");
});

test("an answer that didn't finish is unsure", async () => {
  assert.equal(await judgeFaith(answering(null, "length"), VIDEO, "words"), "unsure");
});

test("an answer outside the schema is unsure", async () => {
  assert.equal(await judgeFaith(answering({ verdict: "maybe" }), VIDEO, "words"), "unsure");
});

test("a verdict whose record fails is still the verdict, logged once", async () => {
  const outcomes: string[] = [];
  const verdict = await judgeFaith(answering({ verdict: "notChristian", reason: "A lecture." }), VIDEO, "words", (event) => {
    outcomes.push(event.outcome);
    if (event.outcome === "accepted") throw new Error("The log is down");
  });
  assert.equal(verdict, "notChristian");
  assert.deepEqual(outcomes, ["accepted"]);
});
