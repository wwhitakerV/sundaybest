import assert from "node:assert/strict";
import test from "node:test";
import { namedChapters } from "../src/generation/scripture.js";
import { mapOutline } from "../src/generation/stages/outline.js";
import { formatTranscript } from "../src/generation/transcript.js";
import { generationInput, outlineOutput } from "./fixtures/generation.js";

test("the plan step keeps About this plan and each day's passage in canonical form", () => {
  const outline = mapOutline(outlineOutput(2), generationInput(2));
  assert.deepEqual(outline.about.overview, ["This plan studies how God's love is shown in giving His Son."]);
  assert.deepEqual(outline.days.map((day) => [day.dayNumber, day.title, day.scripture.reference]), [[1, "Love, day 1", "John 3:16"], [2, "Love, day 2", "John 3:17"]]);
});

test("the plan step must return exactly the requested days", () => {
  assert.throws(() => mapOutline(outlineOutput(2), generationInput(3)), /exactly 3 days/);
});

test("a day's passage must be in a chapter the sermon names", () => {
  const raw = outlineOutput();
  raw.days[0]!.scripture = { book: "Acts", chapter: 5, verseStart: 1, verseEnd: 11, reference: "Acts 5:1-11" };
  assert.throws(() => mapOutline(raw, generationInput()), /Acts 5:1-11 is not named in the transcript/);
});

test("a day's passage may continue past the verse where the sermon starts reading", () => {
  const named = "Uh Luke chapter 16, verse 19. I'm going to show you something about the rich man.";
  const input = generationInput();
  input.transcriptSegments = [{ startMs: 0, endMs: 30_000, text: named }];
  input.transcript = named;
  const raw = outlineOutput();
  raw.days[0]!.scripture = { book: "Luke", chapter: 16, verseStart: 19, verseEnd: 31, reference: "Luke 16:19-31" };
  raw.days[0]!.alsoReferenced = [];
  raw.points[0]!.evidenceBlocks = ["b1"];
  assert.equal(mapOutline(raw, input).days[0]!.scripture.reference, "Luke 16:19-31");
});

test("days may not study overlapping passages", () => {
  const raw = outlineOutput(2);
  raw.days[1]!.scripture = { book: "John", chapter: 3, verseStart: 16, verseEnd: 17, reference: "John 3:16-17" };
  assert.throws(() => mapOutline(raw, generationInput(2)), /Days 1 and 2 study overlapping passages/);
});

test("a passage whose written reference disagrees with its numbers takes the numbers", () => {
  const raw = outlineOutput();
  raw.days[0]!.scripture.reference = "John 3:17";
  assert.equal(mapOutline(raw, generationInput()).days[0]!.scripture.reference, "John 3:16");
});

test("About lists exactly the days' passages, each day's own first, in day order", () => {
  const outline = mapOutline(outlineOutput(2), generationInput(2));
  assert.deepEqual(outline.about.scripturesReferenced.map((citation) => citation.reference), ["John 3:16", "Psalm 23:1-6", "Ephesians 2:1-22", "John 3:17"]);
});

test("a short chapter the sermon names without verses is read whole", () => {
  const passage = mapOutline(outlineOutput(1), generationInput(1)).days[0]!.alsoReferenced[0]!;
  assert.deepEqual(passage, { book: "Psalms", chapter: 23, verseStart: 1, verseEnd: 6, reference: "Psalm 23:1-6" });
});

test("a long chapter named without verses, its verses not given, is read whole and noted", () => {
  const outline = mapOutline(outlineOutput(1), generationInput(1));
  assert.equal(outline.days[0]!.alsoReferenced[1]!.reference, "Ephesians 2:1-22");
  assert.match(outline.notes.join(" "), /Ephesians 2 was named without verses/);
});

test("a long chapter's verses, when the plan step gives them, are the ones read", () => {
  const raw = outlineOutput(1);
  raw.days[0]!.alsoReferenced[1] = { book: "Ephesians", chapter: 2, verseStart: 8, verseEnd: 9, reference: "Ephesians 2:8-9" };
  assert.equal(mapOutline(raw, generationInput(1)).days[0]!.alsoReferenced[1]!.reference, "Ephesians 2:8-9");
});

test("a chapter named without verses that a day already studies is not read again", () => {
  const raw = outlineOutput(1);
  raw.days[0]!.alsoReferenced.push({ book: "John", chapter: 3, verseStart: null, verseEnd: null, reference: "John 3" });
  assert.deepEqual(mapOutline(raw, generationInput(1)).days[0]!.alsoReferenced.map((passage) => passage.reference), ["Psalm 23:1-6", "Ephesians 2:1-22"]);
});

test("malformed plan step output is rejected", () => {
  assert.throws(() => mapOutline({ title: "Missing days" }, generationInput()), /plan step returned invalid content/);
});

test("chapters named together are each named: Genesis 1 and two", () => {
  assert.deepEqual(namedChapters("so in Genesis 1 and two God creates work"), ["Genesis 1", "Genesis 2"]);
});

test("the chapters a sermon names are listed once each, in the order it names them, however they are spoken", () => {
  const source = "Turn with me to first Corinthians thirteen. Later, Psalm 23 verse 1, then 1 Corinthians 13:4 again, and John chapter three.";
  assert.deepEqual(namedChapters(source), ["1 Corinthians 13", "Psalm 23", "John 3"]);
});

test("a point on two days stays on the first, noted", () => {
  const raw = outlineOutput(2);
  raw.days[1]!.pointIds = ["p1", "p2"];
  const outline = mapOutline(raw, generationInput(2));
  assert.deepEqual(outline.days.map((day) => day.pointIds), [["p1"], ["p2"]]);
  assert.match(outline.notes.join(" "), /p1 was on two days/);
});

test("a day left with none of the sermon's points is written again", () => {
  const raw = outlineOutput(2);
  raw.days[1]!.pointIds = ["p1"];
  assert.throws(() => mapOutline(raw, generationInput(2)), /Day 2 carries none of the sermon's points/);
});

test("a day listing a point the sermon doesn't make drops it", () => {
  const raw = outlineOutput(1);
  raw.days[0]!.pointIds.push("p7");
  assert.deepEqual(mapOutline(raw, generationInput(1)).days[0]!.pointIds, ["p1"]);
});

test("a point left off every day is placed on the day whose part of the sermon makes it", () => {
  const raw = outlineOutput(2);
  raw.points.push({ id: "p3", kind: "call", statement: "Keep trusting.", evidenceBlocks: ["b3"] });
  const outline = mapOutline(raw, generationInput(2));
  assert.ok(outline.days.some((day) => day.pointIds.includes("p3")));
  assert.match(outline.notes.join(" "), /p3 was on no day/);
});

test("a point keeps where the sermon makes it: its block and the second it starts, never caption words", () => {
  const points = mapOutline(outlineOutput(2), generationInput(2)).points;
  assert.deepEqual(points.map((point) => [point.id, point.block, point.startSeconds]), [["p1", 3, 60], ["p2", 9, 138]]);
  assert.equal("evidenceQuote" in points[0]!, false);
});

test("a point pointing at no block of the sermon is kept without a time, noted", () => {
  const raw = outlineOutput(1);
  raw.points[0]!.evidenceBlocks = ["b999"];
  const outline = mapOutline(raw, generationInput(1));
  assert.deepEqual([outline.points[0]!.block, outline.points[0]!.startSeconds], [null, null]);
  assert.match(outline.notes.join(" "), /Point p1 points at no block of the sermon/);
});

test("a chapter the sermon names that no day carries is added where the sermon names it", () => {
  const raw = outlineOutput(1);
  raw.days[0]!.alsoReferenced = [{ book: "Psalm", chapter: 23, verseStart: null, verseEnd: null, reference: "Psalm 23" }];
  const outline = mapOutline(raw, generationInput(1));
  assert.deepEqual(outline.days[0]!.alsoReferenced.map((passage) => passage.reference), ["Psalm 23:1-6", "Ephesians 2:1-22"]);
  assert.match(outline.notes.join(" "), /Ephesians 2 was on no day/);
});

test("a chapter no day carries is read in the verses the sermon names, when it names them", () => {
  const input = generationInput(1);
  const last = input.transcriptSegments!.at(-1)!;
  last.text += " You are sealed with the Holy Spirit according to Ephesians 1:13.";
  input.transcript = formatTranscript(input.transcriptSegments!);
  const outline = mapOutline(outlineOutput(1), input);
  assert.ok(outline.days[0]!.alsoReferenced.some((passage) => passage.reference === "Ephesians 1:13"));
  assert.match(outline.notes.join(" "), /Ephesians 1 was on no day/);
  assert.doesNotMatch(outline.notes.join(" "), /Ephesians 1 was named without verses/);
});

test("a day carries the other passages the sermon names in its part, in canonical form", () => {
  const outline = mapOutline(outlineOutput(1), generationInput(1));
  assert.deepEqual(outline.days[0]!.alsoReferenced.map((passage) => passage.reference), ["Psalm 23:1-6", "Ephesians 2:1-22"]);
});

test("a passage the sermon never names is left out, never added", () => {
  const raw = outlineOutput(1);
  raw.days[0]!.alsoReferenced.push({ book: "Romans", chapter: 8, verseStart: null, verseEnd: null, reference: "Romans 8" });
  assert.deepEqual(mapOutline(raw, generationInput(1)).days[0]!.alsoReferenced.map((passage) => passage.reference), ["Psalm 23:1-6", "Ephesians 2:1-22"]);
});

test("the speaker's name is kept only as the sermon or its video gives it", () => {
  const raw = outlineOutput(1);
  raw.speakerName = "Test";
  assert.equal(mapOutline(raw, generationInput(1)).speakerName, "Test");
  raw.speakerName = "Pastor Mike";
  assert.equal(mapOutline(raw, generationInput(1)).speakerName, null);
});

test("each day keeps its one-line summary", () => {
  const outline = mapOutline(outlineOutput(2), generationInput(2));
  assert.deepEqual(outline.days.map((day) => day.summary), ["God gives His Son, day 1", "God gives His Son, day 2"]);
});

test("a day's summary never quotes the sermon: its words stay, plain", () => {
  const raw = outlineOutput(1);
  raw.days[0]!.summary = "“Wait with patience”";
  assert.equal(mapOutline(raw, generationInput(1)).days[0]!.summary, "Wait with patience");
});

test("a day whose summary comes out empty has none, rather than failing the plan at its end", () => {
  const raw = outlineOutput(1);
  raw.days[0]!.summary = "   ";
  assert.equal(mapOutline(raw, generationInput(1)).days[0]!.summary, null);
});

test("About this plan and the days never quote the sermon: its words stay, plain, noted", () => {
  const raw = outlineOutput(1);
  raw.about.overview = ["You are called to “wait with patience and keep trusting” today."];
  raw.days[0]!.focus = "Test: “When I lost my father I learned to wait.”";
  raw.speakerName = "Test";
  const outline = mapOutline(raw, generationInput(1));
  assert.deepEqual(outline.about.overview, ["You are called to wait with patience and keep trusting today."]);
  assert.equal(outline.days[0]!.focus, "When I lost my father I learned to wait.");
  assert.match(outline.notes.join(" "), /kept as plain words/);
});
