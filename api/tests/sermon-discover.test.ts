import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { apiHarness, SEARCH_HIT } from "./fixtures/api-harness.js";

type Harness = Awaited<ReturnType<typeof apiHarness>>;
type Reader = Awaited<ReturnType<Harness["user"]>>;

/** A video stored as a sermon, optionally already judged by the faith check. */
async function sermon(
  harness: Harness,
  n: number,
  verdict: "christian" | "notChristian" | null = "christian",
  { minutesAgo = n, thumbnail = true, transcript = "available" }: { minutesAgo?: number; thumbnail?: boolean; transcript?: string } = {},
): Promise<string> {
  const { rows } = await harness.pg.query<{ id: string }>(
    `insert into sermon_sources (external_id, canonical_url, title, church_or_channel, faith_verdict, thumbnail_url, transcript_status, created_at)
     values ($1, $2, $3, 'A church', $4, $5, $6, now() - make_interval(mins => $7)) returning id`,
    [`popular-${n}`, `https://www.youtube.com/watch?v=popular-${n}`, `Sermon ${n}`, verdict,
      thumbnail ? `https://i.ytimg.com/vi/popular-${n}/hqdefault.jpg` : null, transcript, minutesAgo],
  );
  return rows[0]!.id;
}

/** A plan someone finished building from a sermon, `daysAgo` days ago. */
async function builtFrom(harness: Harness, sermonId: string, daysAgo: number, status = "completed") {
  const { rows: [owner] } = await harness.pg.query<{ id: string }>("insert into users default values returning id");
  const { rows: [plan] } = await harness.pg.query<{ id: string }>(
    "insert into plans (owner_user_id, sermon_id, title, visibility, length_days, quick_check_enabled) values ($1, $2, 'A plan', 'private', 3, false) returning id",
    [owner!.id, sermonId],
  );
  await harness.pg.query(
    `insert into plan_generations (user_id, request_key, plan_id, sermon_id, requested_length, quick_check_enabled, status, finished_at)
     values ($1, $2, $3, $4, 3, false, $5, now() - make_interval(days => $6))`,
    [owner!.id, crypto.randomUUID(), plan!.id, sermonId, status, daysAgo],
  );
}

/** The fake search's one result, judged Christian and built into a plan. */
async function vouchForSearchHit(harness: Harness, reader: Reader) {
  await search(reader, "grace");
  const { rows: [hit] } = await harness.pg.query<{ id: string }>(
    "update sermon_sources set faith_verdict = 'christian' where external_id = $1 returning id", [SEARCH_HIT]);
  await builtFrom(harness, hit!.id, 1);
}

async function discover(reader: Reader) {
  const response = await reader.get("/v1/sermons/discover");
  assert.equal(response.statusCode, 200, response.body);
  return response.json() as { trending: string[]; popular: string[]; sermons: Array<{ id: string; title: string }> };
}

async function search(reader: Reader, q: string) {
  const response = await reader.get(`/v1/sermons/search?q=${encodeURIComponent(q)}`);
  assert.equal(response.statusCode, 200, response.body);
}

test("every sermon in the library is in the gallery, built or not, newest first", async () => {
  const harness = await apiHarness();
  try {
    await sermon(harness, 1, "christian", { minutesAgo: 30 });
    await sermon(harness, 2, "christian", { minutesAgo: 10 });
    await sermon(harness, 3, "christian", { minutesAgo: 20 });
    const reader = await harness.user("gallery-reader");
    assert.deepEqual((await discover(reader)).sermons.map((found) => found.title), ["Sermon 2", "Sermon 3", "Sermon 1"]);
  } finally {
    await harness.close();
  }
});

test("the gallery leaves out a sermon with no thumbnail", async () => {
  const harness = await apiHarness();
  try {
    await sermon(harness, 1, "christian", { thumbnail: false });
    await sermon(harness, 2);
    const reader = await harness.user("thumbless-reader");
    assert.deepEqual((await discover(reader)).sermons.map((found) => found.title), ["Sermon 2"]);
  } finally {
    await harness.close();
  }
});

test("the gallery leaves out a sermon whose transcript can't be had", async () => {
  const harness = await apiHarness();
  try {
    await sermon(harness, 1, "christian", { transcript: "unavailable" });
    await sermon(harness, 2);
    const reader = await harness.user("silent-reader");
    assert.deepEqual((await discover(reader)).sermons.map((found) => found.title), ["Sermon 2"]);
  } finally {
    await harness.close();
  }
});

test("the gallery never offers a sermon judged not Christian, or one not judged", async () => {
  const harness = await apiHarness();
  try {
    await sermon(harness, 1, "notChristian");
    await sermon(harness, 2, null);
    await sermon(harness, 3);
    const reader = await harness.user("clean-reader");
    assert.deepEqual((await discover(reader)).sermons.map((found) => found.title), ["Sermon 3"]);
  } finally {
    await harness.close();
  }
});

test("the gallery leaves out a sermon a build was refused for", async () => {
  const harness = await apiHarness();
  try {
    const refused = await sermon(harness, 1);
    await builtFrom(harness, refused, 1, "failed");
    await harness.pg.query("update plan_generations set refused_for = 'noScripture' where sermon_id = $1", [refused]);
    await sermon(harness, 2);
    const reader = await harness.user("refused-reader");
    assert.deepEqual((await discover(reader)).sermons.map((found) => found.title), ["Sermon 2"]);
  } finally {
    await harness.close();
  }
});

test("a sermon the app couldn't read is left out, and the rest of the gallery still served", async () => {
  const harness = await apiHarness();
  try {
    const broken = await sermon(harness, 1);
    await harness.pg.query("update sermon_sources set church_or_channel = $1 where id = $2", ["x".repeat(201), broken]);
    await sermon(harness, 2);
    const reader = await harness.user("broken-reader");
    assert.deepEqual((await discover(reader)).sermons.map((found) => found.title), ["Sermon 2"]);
  } finally {
    await harness.close();
  }
});

test("popular ranks the gallery's sermons by the plans finished from them", async () => {
  const harness = await apiHarness();
  try {
    const ids = [await sermon(harness, 1), await sermon(harness, 2), await sermon(harness, 3), await sermon(harness, 4)];
    for (const [id, builds] of [[ids[0]!, 1], [ids[1]!, 4], [ids[2]!, 2]] as const) {
      for (let n = 0; n < builds; n++) await builtFrom(harness, id, 60);
    }
    const reader = await harness.user("popular-reader");
    const found = await discover(reader);
    assert.deepEqual(found.popular, [ids[1], ids[2], ids[0]]);
  } finally {
    await harness.close();
  }
});

test("popular puts the newer of two sermons built as often first", async () => {
  const harness = await apiHarness();
  try {
    const older = await sermon(harness, 1, "christian", { minutesAgo: 20 });
    const newer = await sermon(harness, 2, "christian", { minutesAgo: 10 });
    await builtFrom(harness, older, 1);
    await builtFrom(harness, newer, 1);
    const reader = await harness.user("tied-reader");
    assert.deepEqual((await discover(reader)).popular, [newer, older]);
  } finally {
    await harness.close();
  }
});

test("a sermon one person built can be popular", async () => {
  const harness = await apiHarness();
  try {
    const once = await sermon(harness, 1);
    await builtFrom(harness, once, 1);
    const reader = await harness.user("lonely-reader");
    assert.deepEqual((await discover(reader)).popular, [once]);
  } finally {
    await harness.close();
  }
});

test("popular counts only plans that were finished", async () => {
  const harness = await apiHarness();
  try {
    const built = await sermon(harness, 1);
    const failed = await sermon(harness, 2);
    await builtFrom(harness, built, 1);
    for (let n = 0; n < 3; n++) await builtFrom(harness, failed, 1, "failed");
    const reader = await harness.user("finished-reader");
    assert.deepEqual((await discover(reader)).popular, [built]);
  } finally {
    await harness.close();
  }
});

test("the sermons already stored are vouched for, still to be judged when built, and a judged one is left as it is", async () => {
  const harness = await apiHarness();
  try {
    await sermon(harness, 1, null);
    await sermon(harness, 2, "notChristian");
    await harness.pg.exec(await readFile("drizzle/0022_vouch_existing_sermons.sql", "utf8"));
    const { rows } = await harness.pg.query<{ title: string; faith_verdict: string; faith_version: string | null }>(
      "select title, faith_verdict, faith_version from sermon_sources order by title");
    assert.deepEqual(rows.map((row) => [row.title, row.faith_verdict, row.faith_version]), [
      ["Sermon 1", "christian", "vouched-2026-12-14"],
      ["Sermon 2", "notChristian", null],
    ]);
  } finally {
    await harness.close();
  }
});

test("a term named only by a sermon nobody built never trends", async () => {
  const harness = await apiHarness();
  try {
    for (const name of ["a", "b", "c"]) await search(await harness.user(`unbuilt-${name}`), "search church");
    const reader = await harness.user("unbuilt-reader");
    assert.deepEqual((await discover(reader)).trending, []);
  } finally {
    await harness.close();
  }
});

test("a term that's only part of a word never trends", async () => {
  const harness = await apiHarness();
  try {
    await vouchForSearchHit(harness, await harness.user("voucher"));
    for (const name of ["a", "b", "c"]) await search(await harness.user(`partial-${name}`), "earch church");
    const reader = await harness.user("partial-reader");
    assert.deepEqual((await discover(reader)).trending, []);
  } finally {
    await harness.close();
  }
});

test("a term three people searched this week trends, cased as its sermon names it", async () => {
  const harness = await apiHarness();
  try {
    await vouchForSearchHit(harness, await harness.user("voucher"));
    for (const name of ["a", "b", "c"]) await search(await harness.user(`searcher-${name}`), "search CHURCH");
    const reader = await harness.user("trend-reader");
    assert.deepEqual((await discover(reader)).trending, ["Search church"]);
  } finally {
    await harness.close();
  }
});

test("one person searching a term again and again never makes it trend", async () => {
  const harness = await apiHarness();
  try {
    const keen = await harness.user("keen-searcher");
    for (let n = 0; n < 5; n++) await search(keen, "grace");
    assert.deepEqual((await discover(keen)).trending, []);
  } finally {
    await harness.close();
  }
});

test("a term its sermons don't name never trends, however many search it", async () => {
  const harness = await apiHarness();
  try {
    for (const name of ["a", "b", "c"]) await search(await harness.user(`odd-${name}`), "my private words");
    const reader = await harness.user("odd-reader");
    assert.deepEqual((await discover(reader)).trending, []);
  } finally {
    await harness.close();
  }
});

test("a term searched over a week ago no longer trends", async () => {
  const harness = await apiHarness();
  try {
    await vouchForSearchHit(harness, await harness.user("voucher"));
    for (const name of ["a", "b", "c"]) await search(await harness.user(`old-${name}`), "grace");
    await harness.pg.query("update sermon_search_terms set day = (current_date - 8)");
    const reader = await harness.user("late-reader");
    assert.deepEqual((await discover(reader)).trending, []);
  } finally {
    await harness.close();
  }
});

test("searches are forgotten after two weeks", async () => {
  const harness = await apiHarness();
  try {
    const reader = await harness.user("forgetful-reader");
    await vouchForSearchHit(harness, reader);
    await search(reader, "grace");
    await harness.pg.query("update sermon_search_terms set day = (current_date - 15)");
    await search(reader, "search church");
    await discover(reader);
    const { rows } = await harness.pg.query<{ term: string }>("select term from sermon_search_terms");
    assert.deepEqual(rows.map((row) => row.term), ["search church"]);
  } finally {
    await harness.close();
  }
});

test("who searched is never kept", async () => {
  const harness = await apiHarness();
  try {
    const reader = await harness.user("private-reader");
    await vouchForSearchHit(harness, reader);
    await search(reader, "grace");
    const { rows } = await harness.pg.query<{ visitor: string }>("select * from sermon_search_terms");
    assert.equal(rows.length, 1);
    const { rows: users } = await harness.pg.query<{ id: string }>("select id from users");
    const stored = JSON.stringify(rows);
    for (const user of users) {
      assert.ok(!stored.includes(user.id));
      // Nor can it be worked back from the database alone.
      assert.notEqual(rows[0]!.visitor, createHash("sha256").update(`${user.id}:grace`).digest("hex"));
    }
  } finally {
    await harness.close();
  }
});
