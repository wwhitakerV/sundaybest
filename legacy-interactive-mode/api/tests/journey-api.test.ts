import assert from "node:assert/strict";
import test from "node:test";
import { getPlanResponseSchema, getStudyDayResponseSchema } from "../src/contracts/index.js";
import { FACULTIES } from "../src/generation/journey.js";
import { apiHarness } from "./fixtures/api-harness.js";

async function startedPlan(harness: Awaited<ReturnType<typeof apiHarness>>, installationId: string) {
  const reader = await harness.user(installationId);
  const sermonId = await harness.resolveSermon(reader);
  const created = await reader.mutate("POST", "/v1/plans", { sermonId, lengthDays: 1, quickCheckEnabled: false });
  const { planId } = created.json() as { planId: string };
  await harness.worker.runOnce();
  const started = await reader.mutate("POST", `/v1/plans/${planId}/start`);
  assert.equal(started.statusCode, 200, started.body);
  return { reader, planId };
}

test("a plan's days reach the app with their six faculties", async () => {
  const harness = await apiHarness();
  try {
    const { reader, planId } = await startedPlan(harness, "journey-reader");
    const detail = getPlanResponseSchema.parse((await reader.get(`/v1/plans/${planId}`)).json()).plan;
    assert.deepEqual(detail.days[0]!.journey?.faculties.map((entry) => entry.faculty), [...FACULTIES]);
    const day = getStudyDayResponseSchema.parse((await reader.get(`/v1/plans/${planId}/days/1`)).json()).day;
    assert.deepEqual(day.journey, detail.days[0]!.journey);
  } finally {
    await harness.close();
  }
});

test("a plan made before faculties reaches the app without a journey", async () => {
  const harness = await apiHarness();
  try {
    const { reader, planId } = await startedPlan(harness, "journey-legacy-reader");
    await harness.pg.query("update plan_days set journey = null where plan_id = $1", [planId]);
    const detail = getPlanResponseSchema.parse((await reader.get(`/v1/plans/${planId}`)).json()).plan;
    assert.equal(detail.days[0]!.journey, null);
    const day = getStudyDayResponseSchema.parse((await reader.get(`/v1/plans/${planId}/days/1`)).json()).day;
    assert.equal(day.journey, null);
  } finally {
    await harness.close();
  }
});

test("a stored journey that no longer reads is sent as none, never half", async () => {
  const harness = await apiHarness();
  try {
    const { reader, planId } = await startedPlan(harness, "journey-broken-reader");
    await harness.pg.query("update plan_days set journey = $1 where plan_id = $2", [JSON.stringify({ faculties: [] }), planId]);
    const detail = getPlanResponseSchema.parse((await reader.get(`/v1/plans/${planId}`)).json()).plan;
    assert.equal(detail.days[0]!.journey, null);
    const day = getStudyDayResponseSchema.parse((await reader.get(`/v1/plans/${planId}/days/1`)).json()).day;
    assert.equal(day.journey, null);
  } finally {
    await harness.close();
  }
});

test("a study day gives each stage's verse in the reader's translation, once each", async () => {
  const harness = await apiHarness();
  try {
    const { reader, planId } = await startedPlan(harness, "journey-verses-reader");
    const day = getStudyDayResponseSchema.parse((await reader.get(`/v1/plans/${planId}/days/1`)).json()).day;
    const references = [...new Set(day.journey!.faculties.flatMap((entry) => entry.stage?.scripture?.reference ?? []))];
    assert.ok(references.length > 0);
    assert.deepEqual(day.stageVerses.map((passage) => passage.reference), references);
    assert.ok(day.stageVerses.every((passage) => passage.translation === day.scripture.translation && passage.verses.length > 0));
  } finally {
    await harness.close();
  }
});

test("the day's argument stays on the server: neither the plan nor the study day sends it", async () => {
  const harness = await apiHarness();
  try {
    const { reader, planId } = await startedPlan(harness, "journey-argument-reader");
    const detail = (await reader.get(`/v1/plans/${planId}`)).json() as { plan: { days: Array<{ journey: Record<string, unknown> | null }> } };
    const day = (await reader.get(`/v1/plans/${planId}/days/1`)).json() as { day: { journey: Record<string, unknown> | null } };
    assert.ok(detail.plan.days[0]!.journey && day.day.journey);
    assert.equal("argument" in detail.plan.days[0]!.journey, false);
    assert.equal("argument" in day.day.journey, false);
    assert.equal("masterplan" in detail.plan.days[0]!.journey, false);
    assert.equal("masterplan" in day.day.journey, false);
    assert.equal(JSON.stringify(detail).includes("voice"), false);
  } finally {
    await harness.close();
  }
});
