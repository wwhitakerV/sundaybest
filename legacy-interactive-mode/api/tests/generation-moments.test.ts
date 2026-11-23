import assert from "node:assert/strict";
import test from "node:test";
import { clipTimes, editProblem, hasPunctuation, linesOf, momentProblem, runsOf, spokenWords, stretchesOf } from "../src/generation/moments.js";
import type { SermonPoint } from "../src/generation/journey.js";

const segment = (startMs: number, endMs: number, text: string) => ({ startMs, endMs, text });
const point = (id: string, block: number | null): SermonPoint => ({ id, kind: "teaching", statement: id, block, startSeconds: null });

test("a word's time is its share of the segment, by length", () => {
  const words = spokenWords([segment(10_000, 20_000, "aaaa bbbb"), segment(20_000, 30_000, "cc")]);
  assert.deepEqual(words.map((word) => word.word), ["aaaa", "bbbb", "cc"]);
  assert.equal(words[0]!.ms, 10_000);
  assert.equal(words[1]!.ms, 15_000);
});

test("a segment runs to the next one's start when caption durations overlap", () => {
  // The 2:15 case: the last word of a chunk that overlaps the next must fall before the next begins.
  const words = spokenWords([segment(0, 30_000, "aaaa bbbb"), segment(20_000, 40_000, "cc")]);
  assert.equal(words[1]!.ms, 10_000);
});

test("bracketed sounds take no share of the time", () => {
  const words = spokenWords([segment(0, 10_000, "[Applause] aaaa bbbb")]);
  assert.deepEqual(words.map((word) => word.word), ["aaaa", "bbbb"]);
  assert.equal(words[0]!.ms, 0);
});

test("captions with sentence ends have punctuation", () => {
  assert.equal(hasPunctuation(spokenWords([segment(0, 9_000, "Sin is real. It hurts us. Turn back now.")])), true);
});

test("captions with hardly any sentence ends do not", () => {
  const text = `${Array.from({ length: 200 }, () => "word").join(" ")}.`;
  assert.equal(hasPunctuation(spokenWords([segment(0, 9_000, text)])), false);
});

test("a point's stretch runs to the next point by time, not by list order", () => {
  const blocks = [0, 1, 2, 3, 4].map((n) => ({ startMs: n * 60_000, endMs: (n + 1) * 60_000, text: "x" }));
  const points = [point("late", 4), point("early", 2)];
  assert.deepEqual(stretchesOf(["early"], points, blocks, 0), [{ fromMs: 60_000, toMs: 180_000 }]);
});

test("a point's stretch starts a little early, since a point's block can land just after its thought begins", () => {
  const blocks = [0, 1, 2].map((n) => ({ startMs: n * 60_000, endMs: (n + 1) * 60_000, text: "x" }));
  assert.equal(stretchesOf(["a"], [point("a", 2)], blocks, 30_000)[0]!.fromMs, 30_000);
});

test("a point with no block has no stretch", () => {
  assert.deepEqual(stretchesOf(["a"], [point("a", null)], [], 0), []);
});

test("stretches apart make separate runs of words", () => {
  const words = spokenWords([segment(0, 10_000, "one"), segment(10_000, 20_000, "two"), segment(20_000, 30_000, "three")]);
  const runs = runsOf(words, [{ fromMs: 0, toMs: 5_000 }, { fromMs: 20_000, toMs: 30_000 }]);
  assert.deepEqual(runs, [{ first: 0, last: 0 }, { first: 2, last: 2 }]);
});

test("touching stretches join into one run", () => {
  const words = spokenWords([segment(0, 10_000, "one"), segment(10_000, 20_000, "two")]);
  assert.deepEqual(runsOf(words, [{ fromMs: 0, toMs: 10_000 }, { fromMs: 10_000, toMs: 20_000 }]), [{ first: 0, last: 1 }]);
});

const linesFrom = (text: string, starts: readonly number[] | null = null) => {
  const words = spokenWords([segment(0, 60_000, text)]);
  return linesOf(words, [{ first: 0, last: words.length - 1 }], starts);
};

test("lines break on sentence ends", () => {
  assert.deepEqual(linesFrom("Sin is real. It hurts us! Do you see?").map((line) => line.text), ["Sin is real.", "It hurts us!", "Do you see?"]);
});

test("an abbreviation doesn't end a line", () => {
  assert.deepEqual(linesFrom("Watch this i.e. deal with it. Turn back.").map((line) => line.text), ["Watch this i.e. deal with it.", "Turn back."]);
});

test("a full stop before a lower-case word doesn't end a line", () => {
  assert.deepEqual(linesFrom("See 1 Cor. and read on. Go.").map((line) => line.text), ["See 1 Cor. and read on.", "Go."]);
});

test("marked sentence starts break the lines when the captions have no punctuation", () => {
  assert.deepEqual(linesFrom("sin is real it hurts us", [3]).map((line) => line.text), ["sin is real", "it hurts us"]);
});

test("joining the lines gives back every word", () => {
  const text = "Sin is real. It hurts us i.e. everyone. Turn back";
  assert.equal(linesFrom(text).map((line) => line.text).join(" "), text);
});

// Five sentences of two words, twenty seconds each.
const fiveLines = () => {
  const words = spokenWords(Array.from({ length: 5 }, (_, n) => segment(n * 20_000, (n + 1) * 20_000, `Line number${n}.`)));
  return { words, lines: linesOf(words, [{ first: 0, last: words.length - 1 }], null) };
};

test("a clip runs from its first line's start to the start of the line after it", () => {
  const { words, lines } = fiveLines();
  const times = clipTimes(lines, words, 2, 3, 0);
  assert.deepEqual([times.startSeconds, times.endSeconds, times.seconds], [20, 60, 40]);
});

test("a clip keeps going a little past its estimated end, which doesn't count towards its length", () => {
  const { words, lines } = fiveLines();
  const times = clipTimes(lines, words, 2, 3, 2);
  assert.deepEqual([times.endSeconds, times.seconds], [62, 40]);
});

test("a clip's last line ends with its last word", () => {
  const { words, lines } = fiveLines();
  assert.equal(clipTimes(lines, words, 4, 5, 0).endSeconds, 100);
});

test("a clip inside the limits has no problem", () => {
  const { words, lines } = fiveLines();
  assert.equal(momentProblem("see", { startLine: 2, endLine: 3 }, lines, words), null);
});

test("a clip shorter than the least is a problem", () => {
  const { words, lines } = fiveLines();
  assert.match(momentProblem("see", { startLine: 2, endLine: 2 }, lines, words)!, /see runs 20 seconds/);
});

test("a clip longer than the most is a problem", () => {
  const { words, lines } = fiveLines();
  assert.match(momentProblem("hear", { startLine: 1, endLine: 5 }, lines, words)!, /hear runs 100 seconds/);
});

test("a clip on lines that don't exist is a problem", () => {
  const { words, lines } = fiveLines();
  assert.match(momentProblem("see", { startLine: 4, endLine: 9 }, lines, words)!, /line numbers/);
});

test("a clip that ends before it starts is a problem", () => {
  const { words, lines } = fiveLines();
  assert.match(momentProblem("see", { startLine: 3, endLine: 2 }, lines, words)!, /line numbers/);
});

test("a clip across a gap in the sermon is a problem", () => {
  const words = spokenWords(Array.from({ length: 4 }, (_, n) => segment(n * 20_000, (n + 1) * 20_000, `Line number${n}.`)));
  const lines = linesOf(words, [{ first: 0, last: 1 }, { first: 4, last: 7 }], null);
  assert.match(momentProblem("see", { startLine: 1, endLine: 2 }, lines, words)!, /crosses a gap/);
});

// Twelve sentences of two words, ten seconds each.
const twelveLines = () => {
  const words = spokenWords(Array.from({ length: 12 }, (_, n) => segment(n * 10_000, (n + 1) * 10_000, `Line number${n}.`)));
  return { words, lines: linesOf(words, [{ first: 0, last: words.length - 1 }], null) };
};

test("an editor may extend a clip", () => {
  const { words, lines } = twelveLines();
  assert.equal(editProblem("see", { startLine: 4, endLine: 7 }, { startLine: 2, endLine: 9 }, lines, words), null);
});

test("an editor may trim a clip's edges a little", () => {
  const { words, lines } = twelveLines();
  assert.equal(editProblem("see", { startLine: 2, endLine: 10 }, { startLine: 3, endLine: 8 }, lines, words), null);
});

test("an editor can't move a start far later", () => {
  // The Day 1 case: an editor that cut the start and lost what the clip was for.
  const { words, lines } = twelveLines();
  assert.match(editProblem("see", { startLine: 1, endLine: 8 }, { startLine: 4, endLine: 8 }, lines, words)!, /start moved 30 seconds later/);
});

test("an editor can't move an end far earlier", () => {
  const { words, lines } = twelveLines();
  assert.match(editProblem("see", { startLine: 1, endLine: 9 }, { startLine: 1, endLine: 5 }, lines, words)!, /end moved 40 seconds earlier/);
});

test("an editor can't trim both edges until little of the pick is left", () => {
  const { words, lines } = twelveLines();
  assert.match(editProblem("see", { startLine: 1, endLine: 5 }, { startLine: 2, endLine: 3 }, lines, words)!, /lost too much/);
});
