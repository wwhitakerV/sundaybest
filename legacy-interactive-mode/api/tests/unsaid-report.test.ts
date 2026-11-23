import assert from "node:assert/strict";
import test from "node:test";
import { unsaidWordsReport } from "../src/generation/unsaid-report.js";

const rejected = (stage: string, words: string) => ({ stage, outcome: "rejected", error: `Day 1's ${stage.split(" ")[0]} question uses words the preacher never said (${words})` });

test("each stage's tries, how many failed on words, and its outside words by part of speech", () => {
  const report = unsaidWordsReport([
    rejected("see 1", "nouns: tapestry; verbs: weaves"),
    rejected("see 1", "nouns: tapestry, journey"),
    { stage: "see 1", outcome: "accepted", error: null },
    { stage: "do 1", outcome: "accepted", error: null },
  ]);
  const see = report.stages.find((stage) => stage.stage === "see 1")!;
  assert.equal(see.tries, 3);
  assert.equal(see.rejectedForWords, 2);
  assert.deepEqual(see.outsidePerTry, [2, 2]);
  assert.deepEqual(see.words, { nouns: { tapestry: 2, journey: 1 }, verbs: { weaves: 1 } });
  assert.deepEqual(report.stages.find((stage) => stage.stage === "do 1")!.rejectedForWords, 0);
});

test("the run's totals rank each list's words by how often they were used", () => {
  const report = unsaidWordsReport([rejected("see 1", "nouns: journey; adverbs: quietly"), rejected("hear 2", "nouns: tapestry, journey")]);
  assert.equal(report.totals.rejectedForWords, 2);
  assert.deepEqual(report.totals.words.nouns, [{ word: "journey", times: 2 }, { word: "tapestry", times: 1 }]);
  assert.deepEqual(report.totals.words.adverbs, [{ word: "quietly", times: 1 }]);
});

test("rejections for other reasons, and the whole-attempt rows, are counted as tries but carry no words", () => {
  const report = unsaidWordsReport([{ stage: "see 1", outcome: "rejected", error: "Day 1's see question isn't a question" }, { stage: "total", outcome: "failed", error: "x" }]);
  assert.deepEqual(report.stages.map((stage) => [stage.stage, stage.tries, stage.rejectedForWords]), [["see 1", 1, 0]]);
});

test("a rejection recorded before words were filed by part of speech is filed when read", () => {
  const report = unsaidWordsReport([{ stage: "see 1", outcome: "rejected", error: "Day 1's see question uses words the preacher never said (quietly, tapestry)" }]);
  assert.deepEqual(report.stages[0]!.words, { adverbs: { quietly: 1 }, nouns: { tapestry: 1 } });
});
