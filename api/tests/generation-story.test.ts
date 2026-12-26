import assert from "node:assert/strict";
import test from "node:test";
import { mapStory, type StoryPlan } from "../src/generation/story/map-story.js";
import { LINE_MAX, STORY_LENGTHS, STORY_LINES } from "../src/generation/story/prompt.js";
import { planStorySchema } from "../src/contracts/plans.js";
import { writePlanStory } from "../src/generation/story/write-story.js";
import { sermonWords } from "../src/generation/sermon-quotes.js";
import { STORY_VERSION } from "../src/generation/prompts/version.js";
import { createBibleProvider } from "../src/providers/bible-provider.js";
import { fakeCaller, generationInput, teaching, testEnv } from "./fixtures/generation.js";

/** A three-day plan reading John 3:16, Psalm 23:1–6 and Ephesians 2:8–9. */
const PLAN: StoryPlan = {
  title: "God's love",
  about: { overview: ["God's love, given and received."], keyTakeaways: ["Grace is given."] },
  days: [
    { dayNumber: 1, title: "Loved first", summary: null, reading: "God so loved the world.", passages: ["John 3:16"] },
    { dayNumber: 2, title: "Led beside still waters", summary: null, reading: "The Lord is my shepherd.", passages: ["Psalm 23:1-6"] },
    { dayNumber: 3, title: "Saved by grace", summary: null, reading: "By grace you have been saved.", passages: ["Ephesians 2:8-9"] },
  ],
};
const sermon = sermonWords(generationInput(3), null);

function aStory(over: Record<string, unknown> = {}) {
  return {
    days: [
      { day: 1, lines: ["This day was about being loved first.", "God loved you before you did a single thing right.", "John 3:16 says he gave his only Son for the world."] },
      { day: 2, lines: ["This day was about God as your shepherd.", "Psalm 23 says the Lord leads you beside still waters.", "Because God leads you, you don't have to know the whole way."] },
      { day: 3, lines: ["This day was about grace.", "Ephesians 2 says you're saved by grace through faith.", "Grace is what God gave, not something you earned."] },
    ],
    bigIdea: ["God's love comes first, and everything else grows from it."],
    anchor: { reference: "John 3:16" },
    closing: ["You don't have to earn any of this.", "It's already yours."],
    carry: {
      question: "What do you want to hold onto from these three days?",
      options: [
        { day: 1, text: "Remember I'm loved before I do anything" },
        { day: 2, text: "Notice when I'm trying to walk ahead of God" },
        { day: 3, text: "Let grace carry what I can't" },
      ],
    },
    ...over,
  };
}

/** The story with day 1 told in `lines`. */
const withDayOne = (lines: string[]) => aStory({ days: [{ day: 1, lines }, ...aStory().days.slice(1)] });

test("a story with a line for each day, a big idea, an anchor in the plan and a close is kept", () => {
  const story = mapStory(aStory(), PLAN, sermon);
  assert.equal(story.days.length, 3);
  assert.equal(story.anchorReference, "John 3:16");
});

test("a story missing a day's line is rejected", () => {
  assert.throws(() => mapStory(aStory({ days: aStory().days.slice(0, 2) }), PLAN, sermon), /each of the plan's 3 days/);
});

test("a story with a day told twice is rejected", () => {
  const days = [aStory().days[0], aStory().days[0], aStory().days[2]];
  assert.throws(() => mapStory(aStory({ days }), PLAN, sermon), /Day 1 is told more than once/);
});

test("each day's lines are kept one to a line, in order", () => {
  assert.equal(
    mapStory(aStory(), PLAN, sermon).days[0]?.line,
    "This day was about being loved first.\nGod loved you before you did a single thing right.\nJohn 3:16 says he gave his only Son for the world.",
  );
});

test("the big idea and the closing are kept one line to a line", () => {
  const story = mapStory(aStory(), PLAN, sermon);
  assert.equal(story.closing, "You don't have to earn any of this.\nIt's already yours.");
  assert.equal(story.bigIdea, "God's love comes first, and everything else grows from it.");
});

test("a day told in two lines is rejected: it takes the lines it needs to explain", () => {
  assert.throws(() => mapStory(withDayOne(["This day was about being loved first.", "God loved you first."]), PLAN, sermon), /Day 1 needs 3 to 12 lines/);
});

test("a day told in twelve lines is kept: an idea takes as many as it needs", () => {
  const lines = Array.from({ length: 12 }, (_, at) => `This is the plain point number ${String(at + 1)}.`);
  assert.equal(mapStory(withDayOne(lines), PLAN, sermon).days[0]?.line.split("\n").length, 12);
});

test("a day told in more than twelve lines is rejected", () => {
  const lines = Array.from({ length: 13 }, (_, at) => `This is the plain point number ${String(at + 1)}.`);
  assert.throws(() => mapStory(withDayOne(lines), PLAN, sermon), /Day 1 needs 3 to 12 lines/);
});

test("a sentence carried on to the next line is kept", () => {
  const lines = ["This day was about being loved first.", "God loved you before you did anything,", "and before you even knew his name."];
  assert.equal(mapStory(withDayOne(lines), PLAN, sermon).days[0]?.line, lines.join("\n"));
});

test("a fragment is rejected: every line is a whole, plain sentence", () => {
  assert.throws(() => mapStory(withDayOne(["This day was about being loved first.", "God loved you first.", "No lecture."]), PLAN, sermon), /too short to be a whole sentence/);
});

test("an ellipsis is rejected: no dramatic pauses", () => {
  assert.throws(() => mapStory(withDayOne(["This day was about being loved first.", "God loved you first.", "And Jesus just… talked to her."]), PLAN, sermon), /no ellipses/);
});

test("two sentences on one line are rejected", () => {
  assert.throws(() => mapStory(withDayOne(["This day was about being loved first. God loved you first.", "God loved you before you did anything.", "Grace is a gift you receive."]), PLAN, sermon), /one sentence/);
});

test("a day whose last line leaves its sentence unfinished is rejected", () => {
  assert.throws(() => mapStory(withDayOne(["This day was about being loved first.", "God loved you first.", "God loved you before you did anything"]), PLAN, sermon), /end as a sentence/);
});

test("a line longer than a screen reads at a glance is rejected", () => {
  assert.throws(() => mapStory(withDayOne(["This day was about being loved first.", "God loved you first.", `${"God loved you ".repeat(6)}first.`]), PLAN, sermon), /too long/);
});

test("a line broken in two inside itself is rejected: it would show as two screens", () => {
  assert.throws(() => mapStory(withDayOne(["This day was about being loved first.", "God loved you first.", "God loved you\nbefore you did anything."]), PLAN, sermon), /break inside it/);
});

test("a rejected line is quoted back no longer than a line may be", () => {
  const long = `${"God loved you ".repeat(40)}first.`;
  assert.throws(
    () => mapStory(withDayOne(["This day was about being loved first.", "God loved you first.", long]), PLAN, sermon),
    (error: Error) => !error.message.includes(long) && error.message.length < 200,
  );
});

const FIVE = ["God loves you first.", "Grace carries you.", "You are never alone.", "Rest is given freely.", "God stays with you."];

test("a big idea with no lines is rejected", () => {
  assert.throws(() => mapStory(aStory({ bigIdea: [] }), PLAN, sermon), /The big idea needs 1 to 5 lines/);
});

test("a big idea of five lines is kept, and of six rejected", () => {
  assert.equal(mapStory(aStory({ bigIdea: FIVE }), PLAN, sermon).bigIdea.split("\n").length, 5);
  assert.throws(() => mapStory(aStory({ bigIdea: [...FIVE, "God holds you."] }), PLAN, sermon), /The big idea needs 1 to 5 lines/);
});

test("a closing of one line is kept, and of more than four rejected", () => {
  assert.equal(mapStory(aStory({ closing: ["God loves you first."] }), PLAN, sermon).closing, "God loves you first.");
  assert.throws(() => mapStory(aStory({ closing: FIVE }), PLAN, sermon), /The closing needs 1 to 4 lines/);
});

test("each part at its most lines, every one full length, still fits what the plan holds", () => {
  for (const part of ["day", "bigIdea", "closing"] as const) {
    assert.ok(STORY_LINES[part].max * (LINE_MAX + 1) - 1 <= STORY_LENGTHS[part], part);
  }
});

// The server's contract, bounded exactly as the app's is (src/core/api/contracts/plan-story.ts).
test("a story as long as the story step allows is one the plan's contract can hold", () => {
  const story = {
    days: [{ day: 1, line: "x".repeat(STORY_LENGTHS.day) }],
    bigIdea: "x".repeat(STORY_LENGTHS.bigIdea),
    anchor: { reference: "John 3:16", text: "For God so loved the world." },
    closing: "x".repeat(STORY_LENGTHS.closing),
  };
  assert.equal(planStorySchema.safeParse(story).success, true);
});

test("a line ending inside a quotation, curly or straight, is kept", () => {
  const story = mapStory(withDayOne(["This day was about being loved first.", "Jesus said, \u201cCome to me.\u201d", "He told them to 'come and see.'"]), PLAN, sermon);
  assert.equal(story.days[0]?.line.split("\n").length, 3);
});

test("a line naming a saint is never taken for two sentences", () => {
  assert.equal(mapStory(withDayOne(["This day was about being loved first.", "God loved you first.", "St. Paul wrote that love never fails."]), PLAN, sermon).days.length, 3);
});

test("a sermon copied across two lines is rejected", () => {
  const words = teaching(1).split(" ").slice(0, 12);
  const lines = ["This day was about being loved first.", `${words.slice(0, 6).join(" ")}`, `${words.slice(6).join(" ")}.`];
  assert.throws(() => mapStory(withDayOne(lines), PLAN, sermon), /copies the sermon/);
});

test("a stock church phrase split across two lines is rejected", () => {
  const lines = ["This day was about being loved first.", "You don't have to do it in your own", "strength, because God loved you first."];
  assert.throws(() => mapStory(withDayOne(lines), PLAN, sermon), /"in your own strength"/);
});

test("a stock church phrase written with a curly apostrophe is rejected", () => {
  const lines = ["This day was about being loved first.", "God loved you first.", "Whatever happens, God\u2019s got this."];
  assert.throws(() => mapStory(withDayOne(lines), PLAN, sermon), /"god's got this"/);
});

test("a story that copies the sermon word for word is rejected", () => {
  const copied = `${teaching(1).split(" ").slice(0, 12).join(" ")}.`;
  assert.throws(() => mapStory(withDayOne(["This day was about being loved first.", "God loved you first.", copied]), PLAN, sermon), /copies the sermon/);
});

test("a story that leans on churchy summary words is rejected", () => {
  assert.throws(() => mapStory(withDayOne(["This day was about being loved first.", "God loved you first.", "Then you embraced a surrendered life."]), PLAN, sermon), /"embraced"/);
});

test("a story leaning on stock church phrases is rejected", () => {
  assert.throws(() => mapStory(withDayOne(["This day was about being loved first.", "God loved you first.", "You don't have to do it in your own strength."]), PLAN, sermon), /"in your own strength"/);
});

test("the question at the end is kept with an id for each option, in order", () => {
  const { carry } = mapStory(aStory(), PLAN, sermon);
  assert.equal(carry?.question, "What do you want to hold onto from these three days?");
  assert.deepEqual(carry?.options.map(({ id, day }) => [id, day]), [["c1", 1], ["c2", 2], ["c3", 3]]);
});

test("a question too long to read at a glance is rejected", () => {
  const carry = { ...aStory().carry, question: "x".repeat(111) };
  assert.throws(() => mapStory(aStory({ carry }), PLAN, sermon), /question is too long/);
});

test("a question with fewer than three options is rejected", () => {
  const carry = { ...aStory().carry, options: aStory().carry.options.slice(0, 2) };
  assert.throws(() => mapStory(aStory({ carry }), PLAN, sermon), /3 to 5 options/);
});

test("a question with more than five options is rejected", () => {
  const extra = ["Pray first", "Rest more", "Read slowly"].map((text) => ({ day: 1, text }));
  const carry = { ...aStory().carry, options: [...aStory().carry.options, ...extra] };
  assert.throws(() => mapStory(aStory({ carry }), PLAN, sermon), /3 to 5 options/);
});

test("an option offered twice is rejected", () => {
  const [first] = aStory().carry.options;
  const carry = { ...aStory().carry, options: [first, first, aStory().carry.options[2]] };
  assert.throws(() => mapStory(aStory({ carry }), PLAN, sermon), /offered twice/);
});

test("an option offered twice and too long is never quoted back in full", () => {
  const long = { day: 1, text: "x".repeat(400) };
  assert.throws(
    () => mapStory(aStory({ carry: { ...aStory().carry, options: [long, long, aStory().carry.options[2]] } }), PLAN, sermon),
    (error: Error) => !error.message.includes(long.text),
  );
});

test("an option tied to a day the plan doesn't have is rejected", () => {
  const options = [...aStory().carry.options.slice(0, 2), { day: 9, text: "Keep going" }];
  assert.throws(() => mapStory(aStory({ carry: { ...aStory().carry, options } }), PLAN, sermon), /Day 9/);
});

test("an option too long to read at a glance is rejected", () => {
  const options = [...aStory().carry.options.slice(0, 2), { day: 3, text: "x".repeat(81) }];
  assert.throws(() => mapStory(aStory({ carry: { ...aStory().carry, options } }), PLAN, sermon), /option is too long/);
});

test("an option that copies the sermon is rejected", () => {
  const options = [...aStory().carry.options.slice(0, 2), { day: 3, text: teaching(1).slice(0, 80) }];
  assert.throws(() => mapStory(aStory({ carry: { ...aStory().carry, options } }), PLAN, sermon), /copies the sermon/);
});

test("a story anchored on a passage the plan never reads is rejected", () => {
  assert.throws(() => mapStory(aStory({ anchor: { reference: "Romans 8:28" } }), PLAN, sermon), /isn't one of the plan's passages/);
});

test("a story anchored on more than three verses is rejected", () => {
  assert.throws(() => mapStory(aStory({ anchor: { reference: "Psalm 23:1-5" } }), PLAN, sermon), /three verses at most/);
});

test("the anchor may be a few verses of a longer passage the plan reads", () => {
  assert.equal(mapStory(aStory({ anchor: { reference: "Psalm 23:1-2" } }), PLAN, sermon).anchorReference, "Psalm 23:1-2");
});

test("a plan's story is written with its anchor's words from the Bible, never the model's", async () => {
  const { caller } = fakeCaller({ story: () => aStory() });
  const story = await writePlanStory(caller, createBibleProvider(testEnv()), PLAN, sermon);
  assert.ok(story);
  assert.equal(story.version, STORY_VERSION);
  assert.equal(story.anchor.reference, "John 3:16");
  assert.match(story.anchor.text, /loved the world/);
});

test("a plan's story is kept with its question and options", async () => {
  const { caller } = fakeCaller({ story: () => aStory() });
  const story = await writePlanStory(caller, createBibleProvider(testEnv()), PLAN, sermon);
  assert.equal(story?.carry.options[0]?.id, "c1");
});

test("a story that fails its checks is asked for again, told why", async () => {
  const { caller, requests } = fakeCaller({
    story: (_task, call) => (call === 1 ? aStory({ anchor: { reference: "Romans 8:28" } }) : aStory()),
  });
  const story = await writePlanStory(caller, createBibleProvider(testEnv()), PLAN, sermon);
  assert.ok(story);
  assert.match(requests.at(-1)!.task, /isn't one of the plan's passages/);
});

test("a story that can't be written is none, never a failed plan", async () => {
  const { caller } = fakeCaller({ story: () => aStory({ anchor: { reference: "Romans 8:28" } }) });
  assert.equal(await writePlanStory(caller, createBibleProvider(testEnv()), PLAN, sermon), null);
});
