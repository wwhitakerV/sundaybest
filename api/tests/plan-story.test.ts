import assert from "node:assert/strict";
import test from "node:test";
import { getPlanResponseSchema } from "../src/contracts/index.js";
import { apiHarness } from "./fixtures/api-harness.js";
import { findPlansForStory, writeStoryFor } from "../src/worker/plan-story.js";

/** A plan built through the real worker, read back as the app reads it. */
async function builtPlan(harness: Awaited<ReturnType<typeof apiHarness>>, reader = "story-reader") {
  const as = await harness.user(reader);
  const sermonId = await harness.resolveSermon(as);
  const created = await as.mutate("POST", "/v1/plans", { sermonId, lengthDays: 3, quickCheckEnabled: false });
  assert.equal(created.statusCode, 200, created.body);
  const { planId } = created.json();
  assert.equal(await harness.worker.runOnce(), true);
  const read = async () => getPlanResponseSchema.parse((await as.get(`/v1/plans/${planId}`)).json()).plan;
  return { planId, read };
}

test("a new plan is told as a story once it's ready, its anchor in the Bible's own words", async () => {
  const harness = await apiHarness();
  try {
    const { read } = await builtPlan(harness);
    const plan = await read();
    assert.ok(plan.story);
    assert.equal(plan.story.days.length, 3);
    assert.ok(plan.story.anchor.text.length > 0);
    assert.equal(harness.counts.stories, 1);
  } finally {
    await harness.close();
  }
});

test("a plan whose story can't be written is still ready, with no story", async () => {
  const harness = await apiHarness();
  try {
    harness.flags.storyAnswer = { days: [], bigIdea: "x", anchor: { reference: "Romans 8:28" }, closing: "x" };
    const { read } = await builtPlan(harness);
    const plan = await read();
    assert.equal(plan.status === "ready" || plan.status === "active", true);
    assert.equal(plan.story, null);
  } finally {
    await harness.close();
  }
});

test("a plan's story is sent with no question: the film asks nothing now", async () => {
  const harness = await apiHarness();
  try {
    const { planId, read } = await builtPlan(harness);
    const stored = (await harness.pg.query<{ story: Record<string, unknown> }>("select story from plans where id = $1", [planId])).rows[0]!.story;
    const withQuestion = { ...stored, carry: { question: "What do you want to hold onto?", options: [{ id: "c1", day: 1, text: "Hold on" }] } };
    await harness.pg.query("update plans set story = $1 where id = $2", [JSON.stringify(withQuestion), planId]);
    const { story } = await read();
    assert.ok(story);
    assert.equal("carry" in story, false);
  } finally {
    await harness.close();
  }
});

test("a story kept before the question existed is still sent, with no question", async () => {
  const harness = await apiHarness();
  try {
    const { planId, read } = await builtPlan(harness);
    const older = { version: "sundaybest-story-1", days: [{ day: 1, line: "It started." }], bigIdea: "A", anchor: { reference: "John 3:16", text: "For God" }, closing: "B" };
    await harness.pg.query("update plans set story = $1 where id = $2", [JSON.stringify(older), planId]);
    const { story } = await read();
    assert.equal(story?.bigIdea, "A");
  } finally {
    await harness.close();
  }
});

test("a story kept in a shape the app can't read is sent as none", async () => {
  const harness = await apiHarness();
  try {
    const { planId, read } = await builtPlan(harness);
    await harness.pg.query("update plans set story = $1 where id = $2", [JSON.stringify({ days: "broken" }), planId]);
    assert.equal((await read()).story, null);
  } finally {
    await harness.close();
  }
});

test("plans are found for their stories by name, any case", async () => {
  const harness = await apiHarness();
  try {
    const { planId } = await builtPlan(harness);
    const found = await findPlansForStory(harness.db, { names: ["god's LOVE"] });
    assert.deepEqual(found.map(({ id }) => id), [planId]);
  } finally {
    await harness.close();
  }
});

test("a name that matches more than one plan stops, saying which", async () => {
  const harness = await apiHarness();
  try {
    await builtPlan(harness, "first-reader");
    await builtPlan(harness, "second-reader");
    await assert.rejects(findPlansForStory(harness.db, { names: ["God's love"] }), /matches 2 plans/);
  } finally {
    await harness.close();
  }
});

test("a name that matches no plan stops, saying so", async () => {
  const harness = await apiHarness();
  try {
    await assert.rejects(findPlansForStory(harness.db, { names: ["Nowhere"] }), /No plan is named like "Nowhere"/);
  } finally {
    await harness.close();
  }
});

test("a story written to be read first is kept nowhere", async () => {
  const harness = await apiHarness();
  try {
    const { planId, read } = await builtPlan(harness);
    await harness.pg.query("update plans set story = null where id = $1", [planId]);
    const { generator } = harness;
    const story = await writeStoryFor(harness.db, generator, planId, { save: false });
    assert.ok(story);
    assert.equal((await read()).story, null);
  } finally {
    await harness.close();
  }
});

test("a story too long for the app to read is sent as none, never a plan the app can't open", async () => {
  const harness = await apiHarness();
  try {
    const { planId, read } = await builtPlan(harness);
    const long = { days: [{ day: 1, line: "x".repeat(1001) }], bigIdea: "A", anchor: { reference: "John 3:16", text: "For God" }, closing: "B" };
    await harness.pg.query("update plans set story = $1 where id = $2", [JSON.stringify(long), planId]);
    assert.equal((await read()).story, null);
  } finally {
    await harness.close();
  }
});

test("a plan copied from another reader's keeps its story, with no model call for one", async () => {
  const harness = await apiHarness();
  try {
    const first = await builtPlan(harness, "first-reader");
    const second = await builtPlan(harness, "second-reader");
    assert.deepEqual((await second.read()).story, (await first.read()).story);
    assert.equal(harness.counts.stories, 1);
  } finally {
    await harness.close();
  }
});

test("a plan copied from one with no story is given its own", async () => {
  const harness = await apiHarness();
  try {
    const first = await builtPlan(harness, "first-reader");
    await harness.pg.query("update plans set story = null where id = $1", [first.planId]);
    const second = await builtPlan(harness, "second-reader");
    assert.ok((await second.read()).story);
    assert.equal(harness.counts.stories, 2);
  } finally {
    await harness.close();
  }
});

test("a story that can't be written is asked for three times at most", async () => {
  const harness = await apiHarness();
  try {
    harness.flags.storyAnswer = { days: [], bigIdea: "x", anchor: { reference: "Romans 8:28" }, closing: "x" };
    await builtPlan(harness);
    assert.equal(harness.counts.stories, 3);
  } finally {
    await harness.close();
  }
});
