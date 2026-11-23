import assert from "node:assert/strict";
import test from "node:test";
import { dayPassages, fallbackVerse, placeVerse, stagePhrase, type DayPassage } from "../src/generation/stage-scripture.js";

const verses = (numbers: readonly number[], word: string) => numbers.map((number) => ({ number, text: `${word} verse ${number} says she took the fruit.` }));
const passage = (reference: string, numbers: readonly number[]): DayPassage => ({ reference, BSB: verses(numbers, "bsb"), KJV: verses(numbers, "kjv") });
const passages = [passage("Genesis 3:1-7", [1, 2, 3, 4, 5, 6, 7]), passage("Psalm 23", [1, 2, 3, 4, 5, 6])];

test("a verse inside the day's passage is placed, in canonical form", () => {
  assert.deepEqual(placeVerse("Genesis 3:6-7", passages), { reference: "Genesis 3:6-7" });
});

test("one verse is written without a range", () => {
  assert.deepEqual(placeVerse("Genesis 3:6-6", passages), { reference: "Genesis 3:6" });
});

test("a verse may come from a chapter the day names whole", () => {
  assert.deepEqual(placeVerse("Psalm 23:4", passages), { reference: "Psalm 23:4" });
});

test("Psalms and Psalm are the same book", () => {
  assert.deepEqual(placeVerse("Psalms 23:4", passages), { reference: "Psalm 23:4" });
});

test("a verse outside the day's passages is refused", () => {
  assert.match(placeVerse("Romans 8:1", passages).problem!, /isn't in this day's passages/);
});

test("a verse past the passage's end is refused", () => {
  assert.match(placeVerse("Genesis 3:8", passages).problem!, /isn't in this day's passages/);
});

test("more than three verses is refused", () => {
  assert.match(placeVerse("Genesis 3:1-7", passages).problem!, /7 verses; at most 3/);
});

test("a verse only one translation has is refused", () => {
  const uneven: DayPassage = { reference: "John 7:50-53", BSB: verses([50, 51, 52], "bsb"), KJV: verses([50, 51, 52, 53], "kjv") };
  assert.match(placeVerse("John 7:53", [uneven]).problem!, /isn't in this day's passages/);
});

test("a reference that isn't one is refused", () => {
  assert.match(placeVerse("the first chapter", passages).problem!, /chapter and verse/);
});

test("the fallback is the start of the day's own passage, three verses at most", () => {
  assert.equal(fallbackVerse(passages), "Genesis 3:1-3");
});

test("the fallback of a day with no readable passage is none", () => {
  assert.equal(fallbackVerse([]), null);
});

test("a phrase word for word in the verse is kept", () => {
  assert.equal(stagePhrase("she took the fruit", "Genesis 3:6", passages, "BSB"), "she took the fruit");
});

test("a phrase matches whatever its capitals and punctuation", () => {
  assert.equal(stagePhrase("She took, the fruit", "Genesis 3:6", passages, "KJV"), "She took, the fruit");
});

test("a phrase that isn't in the verse is dropped", () => {
  assert.equal(stagePhrase("he ate the apple", "Genesis 3:6", passages, "BSB"), null);
});

test("no phrase stays none", () => {
  assert.equal(stagePhrase(null, "Genesis 3:6", passages, "BSB"), null);
});

// Psalm 23 has six verses; verse 3 reads in only one translation, as Matthew 18:11 does.
const fakeBible = {
  getPassage: async ({ reference, translation }: { reference: string; translation: string }) => {
    const verse = Number(/:(\d+)$/.exec(reference)?.[1]);
    if (!/^Psalm 23:\d+$/.test(reference) || verse > 6 || (verse === 3 && translation === "BSB")) throw new Error("no such verse");
    return { verses: [{ number: verse, text: `${translation} ${verse}` }] };
  },
} as never;
const dayNaming = (alsoReferenced: unknown[]) => ({ scripture: { reference: "Psalm 23:1" }, alsoReferenced }) as never;

test("a chapter a day names whole is read verse by verse, past a verse a translation omits", async () => {
  const [, chapter] = await dayPassages(dayNaming([{ reference: "Psalm 23" }]), fakeBible);
  assert.equal(chapter!.reference, "Psalm 23");
  assert.deepEqual(chapter!.BSB.map((verse) => verse.number), [1, 2, 4, 5, 6]);
  assert.deepEqual(chapter!.KJV.map((verse) => verse.number), [1, 2, 3, 4, 5, 6]);
});

test("a passage that doesn't read is left out", async () => {
  const passages = await dayPassages(dayNaming([{ reference: "Nowhere 9" }]), fakeBible);
  assert.deepEqual(passages.map((passage) => passage.reference), ["Psalm 23:1"]);
});

test("a day naming many passages offers only the first few, so its prompt stays small", async () => {
  const many = Array.from({ length: 20 }, () => ({ reference: "Psalm 23" }));
  assert.equal((await dayPassages(dayNaming(many), fakeBible)).length, 6);
});
