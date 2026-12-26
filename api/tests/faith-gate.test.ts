import assert from "node:assert/strict";
import test from "node:test";
import { FAITH_VERSION } from "../src/generation/prompts/version.js";
import { apiHarness } from "./fixtures/api-harness.js";

type Harness = Awaited<ReturnType<typeof apiHarness>>;
type Reader = Awaited<ReturnType<Harness["user"]>>;

const NOT_CHRISTIAN = { verdict: "notChristian", reason: "A lecture arguing against the faith." };
const WARNING = /will pause plan-making on this device/;
/** Captions with no Bible chapter named at all, as a gaming video's. */
const NO_CHAPTER = ["Welcome back to the channel, today we are building a spear only base.", "Smash that like button and never quit."];
/** Captions naming one chapter and little else: a thin sermon that just misses the bar. */
const THIN = ["Turn with me to John 3 this morning.", "God loves you, and that is the whole message today."];

/** Another video, stored as a sermon, so one reader can try several. */
async function anotherSermon(harness: Harness, n: number): Promise<string> {
  const { rows } = await harness.pg.query<{ id: string }>(
    "insert into sermon_sources (external_id, canonical_url, title, church_or_channel) values ($1, $2, $3, 'Some channel') returning id",
    [`video-${n}`, `https://www.youtube.com/watch?v=video-${n}`, `Video ${n}`],
  );
  return rows[0]!.id;
}

/** Asks for a plan from a sermon and runs the worker once; the build as the reader sees it. */
async function build(harness: Harness, reader: Reader, sermonId: string) {
  const created = await reader.mutate("POST", "/v1/plans", { sermonId, lengthDays: 3, quickCheckEnabled: false });
  assert.equal(created.statusCode, 200, created.body);
  await harness.worker.runOnce();
  return generation(reader, created.json().generationId);
}

async function generation(reader: Reader, id: string) {
  const status = await reader.get(`/v1/plan-generations/${id}`);
  assert.equal(status.statusCode, 200, status.body);
  return status.json().generation as { id: string; status: string; error: { code: string; message: string } | null };
}

async function refuseSermons(harness: Harness, reader: Reader, count: number) {
  harness.flags.faithAnswer = NOT_CHRISTIAN;
  for (let n = 1; n <= count; n++) await build(harness, reader, await anotherSermon(harness, n));
}

test("a video that isn't Christian preaching fails before any plan call, saying why", async () => {
  const harness = await apiHarness();
  try {
    harness.flags.faithAnswer = NOT_CHRISTIAN;
    const reader = await harness.user("faith-reader");
    const built = await build(harness, reader, await harness.resolveSermon(reader));
    assert.equal(built.status, "failed");
    assert.equal(built.error?.code, "unsupportedSource");
    assert.match(built.error!.message, /SundayBest makes Bible studies from Christian sermons/);
    assert.doesNotMatch(built.error!.message, WARNING);
    assert.equal(harness.counts.openai, 0);
  } finally {
    await harness.close();
  }
});

test("an unsure verdict lets the sermon be built", async () => {
  const harness = await apiHarness();
  try {
    harness.flags.faithAnswer = { verdict: "unsure", reason: "Hard to tell." };
    const reader = await harness.user("unsure-reader");
    assert.equal((await build(harness, reader, await harness.resolveSermon(reader))).status, "completed");
  } finally {
    await harness.close();
  }
});

test("a sermon is judged once, whoever builds from it next", async () => {
  const harness = await apiHarness();
  try {
    const first = await harness.user("first-reader");
    const sermonId = await harness.resolveSermon(first);
    await build(harness, first, sermonId);
    // Another length, so it's written afresh rather than copied.
    const second = await harness.user("second-reader");
    const created = await second.mutate("POST", "/v1/plans", { sermonId, lengthDays: 4, quickCheckEnabled: false });
    await harness.worker.runOnce();
    assert.equal((await generation(second, created.json().generationId)).status, "completed");
    assert.equal(harness.counts.faiths, 1);
  } finally {
    await harness.close();
  }
});

test("a stored verdict that isn't one the check gives is judged afresh", async () => {
  const harness = await apiHarness();
  try {
    const reader = await harness.user("garbled-reader");
    const sermonId = await harness.resolveSermon(reader);
    await harness.pg.query("update sermon_sources set faith_verdict = 'maybe', faith_version = $2 where id = $1", [sermonId, FAITH_VERSION]);
    assert.equal((await build(harness, reader, sermonId)).status, "completed");
    assert.equal(harness.counts.faiths, 1);
  } finally {
    await harness.close();
  }
});

test("a copy of a plan built before the faith check is judged before it's copied", async () => {
  const harness = await apiHarness();
  try {
    // Built while the check couldn't tell, so no verdict was kept.
    harness.flags.faithAnswer = { verdict: "unsure", reason: "Hard to tell." };
    const first = await harness.user("early-reader");
    const sermonId = await harness.resolveSermon(first);
    assert.equal((await build(harness, first, sermonId)).status, "completed");
    harness.flags.faithAnswer = NOT_CHRISTIAN;
    const copied = await build(harness, await harness.user("copying-reader"), sermonId);
    assert.equal(copied.status, "failed");
    assert.equal(copied.error?.code, "unsupportedSource");
  } finally {
    await harness.close();
  }
});

/** Dates every refusal of one sermon `daysAgo` days back. */
async function struckDaysAgo(harness: Harness, sermonId: string, daysAgo: number) {
  await harness.pg.query(
    "update plan_generations set refused_at = now() - make_interval(days => $2) where sermon_id = $1 and refused_at is not null",
    [sermonId, daysAgo]);
}

test("trying a refused video again never pushes a pause later", async () => {
  const harness = await apiHarness();
  try {
    const reader = await harness.user("again-reader");
    harness.flags.faithAnswer = NOT_CHRISTIAN;
    const early = await anotherSermon(harness, 1);
    await build(harness, reader, early);
    await struckDaysAgo(harness, early, 3);
    await build(harness, reader, early);
    for (let n = 2; n <= 5; n++) await build(harness, reader, await anotherSermon(harness, n));
    harness.flags.faithAnswer = null;
    const paused = await build(harness, reader, await harness.resolveSermon(reader));
    assert.match(paused.error!.message, /again in 4 days/);
  } finally {
    await harness.close();
  }
});

test("retrying a refused build never pushes a pause later", async () => {
  const harness = await apiHarness();
  try {
    const reader = await harness.user("retry-date-reader");
    harness.flags.faithAnswer = NOT_CHRISTIAN;
    const early = await anotherSermon(harness, 1);
    const first = await build(harness, reader, early);
    await struckDaysAgo(harness, early, 3);
    const retried = await reader.mutate("POST", `/v1/plan-generations/${first.id}/retry`);
    assert.equal(retried.statusCode, 200, retried.body);
    await harness.worker.runOnce();
    for (let n = 2; n <= 5; n++) await build(harness, reader, await anotherSermon(harness, n));
    harness.flags.faithAnswer = null;
    const paused = await build(harness, reader, await harness.resolveSermon(reader));
    assert.match(paused.error!.message, /again in 4 days/);
  } finally {
    await harness.close();
  }
});

test("a second video refused this week warns that plan-making will pause", async () => {
  const harness = await apiHarness();
  try {
    const reader = await harness.user("warned-reader");
    harness.flags.faithAnswer = NOT_CHRISTIAN;
    await build(harness, reader, await anotherSermon(harness, 1));
    const second = await build(harness, reader, await anotherSermon(harness, 2));
    assert.match(second.error!.message, WARNING);
  } finally {
    await harness.close();
  }
});

test("retrying the same refused video never counts as another strike", async () => {
  const harness = await apiHarness();
  try {
    const reader = await harness.user("retrying-reader");
    harness.flags.faithAnswer = NOT_CHRISTIAN;
    const first = await build(harness, reader, await anotherSermon(harness, 1));
    for (let tries = 0; tries < 2; tries++) {
      const retried = await reader.mutate("POST", `/v1/plan-generations/${first.id}/retry`);
      assert.equal(retried.statusCode, 200, retried.body);
      await harness.worker.runOnce();
    }
    assert.doesNotMatch((await generation(reader, first.id)).error!.message, WARNING);
  } finally {
    await harness.close();
  }
});

test("a video naming no Bible chapter at all counts as a strike", async () => {
  const harness = await apiHarness();
  try {
    const reader = await harness.user("no-chapter-reader");
    harness.flags.transcript = NO_CHAPTER;
    await build(harness, reader, await anotherSermon(harness, 1));
    harness.flags.transcript = null;
    harness.flags.faithAnswer = NOT_CHRISTIAN;
    assert.match((await build(harness, reader, await anotherSermon(harness, 2))).error!.message, WARNING);
  } finally {
    await harness.close();
  }
});

test("a thin sermon that just misses the Scripture bar isn't a strike", async () => {
  const harness = await apiHarness();
  try {
    const reader = await harness.user("thin-reader");
    harness.flags.transcript = THIN;
    await build(harness, reader, await anotherSermon(harness, 1));
    harness.flags.transcript = null;
    harness.flags.faithAnswer = NOT_CHRISTIAN;
    assert.doesNotMatch((await build(harness, reader, await anotherSermon(harness, 2))).error!.message, WARNING);
  } finally {
    await harness.close();
  }
});

test("five videos refused in a week pause plan-making before anything is fetched", async () => {
  const harness = await apiHarness();
  try {
    const reader = await harness.user("paused-reader");
    await refuseSermons(harness, reader, 5);
    harness.flags.faithAnswer = null;
    const transcripts = harness.counts.transcripts;
    const paused = await build(harness, reader, await harness.resolveSermon(reader));
    assert.equal(paused.status, "failed");
    assert.equal(paused.error?.code, "paused");
    assert.match(paused.error!.message, /Plan-making is paused on this device/);
    assert.match(paused.error!.message, /again in 7 days/);
    assert.equal(harness.counts.transcripts, transcripts);
  } finally {
    await harness.close();
  }
});

test("the pause lifts once the oldest strike is a week old", async () => {
  const harness = await apiHarness();
  try {
    const reader = await harness.user("lifted-reader");
    await refuseSermons(harness, reader, 5);
    await harness.pg.query("update plan_generations set refused_at = now() - interval '8 days' where sermon_id = (select id from sermon_sources where external_id = 'video-1')");
    harness.flags.faithAnswer = null;
    assert.equal((await build(harness, reader, await harness.resolveSermon(reader))).status, "completed");
  } finally {
    await harness.close();
  }
});

test("a pause belongs to the device that earned it", async () => {
  const harness = await apiHarness();
  try {
    await refuseSermons(harness, await harness.user("paused-device"), 5);
    harness.flags.faithAnswer = null;
    const other = await harness.user("other-device");
    assert.equal((await build(harness, other, await harness.resolveSermon(other))).status, "completed");
  } finally {
    await harness.close();
  }
});

test("search never offers a sermon judged not Christian", async () => {
  const harness = await apiHarness();
  try {
    const reader = await harness.user("search-reader");
    harness.flags.faithAnswer = NOT_CHRISTIAN;
    await build(harness, reader, await anotherSermon(harness, 1));
    await anotherSermon(harness, 2);
    const found = await reader.get(`/v1/sermons/search?q=${encodeURIComponent("Video")}`);
    assert.equal(found.statusCode, 200, found.body);
    const titles = found.json().sermons.map((sermon: { title: string }) => sermon.title);
    assert.ok(titles.includes("Video 2"), titles.join(", "));
    assert.ok(!titles.includes("Video 1"), titles.join(", "));
  } finally {
    await harness.close();
  }
});
