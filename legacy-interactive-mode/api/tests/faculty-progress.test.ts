import assert from "node:assert/strict";
import test from "node:test";
import { finishFacultyResponseSchema, getPlanResponseSchema, getStudyDayResponseSchema } from "../src/contracts/index.js";
import { apiHarness } from "./fixtures/api-harness.js";

type Harness = Awaited<ReturnType<typeof apiHarness>>;

/** A reader's plan, made and started: `lengthDays` days, day 1 open. */
async function startedPlan(harness: Harness, installationId: string, lengthDays = 1) {
  const reader = await harness.user(installationId);
  const sermonId = await harness.resolveSermon(reader);
  const created = await reader.mutate("POST", "/v1/plans", { sermonId, lengthDays, quickCheckEnabled: false });
  const { planId } = created.json() as { planId: string };
  await harness.worker.runOnce();
  assert.equal((await reader.mutate("POST", `/v1/plans/${planId}/start`)).statusCode, 200);
  return { reader, planId };
}

test("a plan's days reach the app with their focus", async () => {
  const harness = await apiHarness();
  try {
    const { reader, planId } = await startedPlan(harness, "focus-reader");
    const { rows } = await harness.pg.query<{ focus: string | null }>("select focus from plan_days where plan_id = $1", [planId]);
    const plan = getPlanResponseSchema.parse((await reader.get(`/v1/plans/${planId}`)).json()).plan;
    assert.ok(rows[0]?.focus);
    assert.equal(plan.days[0]!.focus, rows[0]?.focus);
    const day = getStudyDayResponseSchema.parse((await reader.get(`/v1/plans/${planId}/days/1`)).json()).day;
    assert.equal(day.focus, rows[0]?.focus);
  } finally {
    await harness.close();
  }
});

test("finishing a faculty records it on the day, and the day is under way", async () => {
  const harness = await apiHarness();
  try {
    const { reader, planId } = await startedPlan(harness, "faculty-reader");
    const finished = await reader.mutate("PUT", `/v1/plans/${planId}/days/1/faculties/hear`);
    assert.equal(finished.statusCode, 200, finished.body);
    assert.deepEqual(finishFacultyResponseSchema.parse(finished.json()).finishedFaculties, ["hear"]);

    await reader.mutate("PUT", `/v1/plans/${planId}/days/1/faculties/see`);
    const plan = getPlanResponseSchema.parse((await reader.get(`/v1/plans/${planId}`)).json()).plan;
    assert.deepEqual(plan.days[0]!.progress.finishedFaculties, ["see", "hear"]);
    assert.equal(plan.days[0]!.progress.status, "inProgress");
    const day = getStudyDayResponseSchema.parse((await reader.get(`/v1/plans/${planId}/days/1`)).json()).day;
    assert.deepEqual(day.progress.finishedFaculties, ["see", "hear"]);
  } finally {
    await harness.close();
  }
});

test("finishing a faculty again changes nothing", async () => {
  const harness = await apiHarness();
  try {
    const { reader, planId } = await startedPlan(harness, "faculty-again-reader");
    await reader.mutate("PUT", `/v1/plans/${planId}/days/1/faculties/see`);
    const again = await reader.mutate("PUT", `/v1/plans/${planId}/days/1/faculties/see`);
    assert.equal(again.statusCode, 200, again.body);
    assert.deepEqual(finishFacultyResponseSchema.parse(again.json()).finishedFaculties, ["see"]);
  } finally {
    await harness.close();
  }
});

test("a finished faculty never marks a Reader step done", async () => {
  const harness = await apiHarness();
  try {
    const { reader, planId } = await startedPlan(harness, "faculty-steps-reader");
    await reader.mutate("PUT", `/v1/plans/${planId}/days/1/faculties/see`);
    const plan = getPlanResponseSchema.parse((await reader.get(`/v1/plans/${planId}`)).json()).plan;
    assert.deepEqual(plan.days[0]!.progress.completedSteps, []);
  } finally {
    await harness.close();
  }
});

test("a faculty of a day not open yet can't be finished", async () => {
  const harness = await apiHarness();
  try {
    const { reader, planId } = await startedPlan(harness, "faculty-locked-reader", 2);
    const locked = await reader.mutate("PUT", `/v1/plans/${planId}/days/2/faculties/see`);
    assert.equal(locked.json().error.code, "DAY_LOCKED", locked.body);
  } finally {
    await harness.close();
  }
});

test("only the reader whose plan it is can finish its faculties", async () => {
  const harness = await apiHarness();
  try {
    const { planId } = await startedPlan(harness, "faculty-owner-reader");
    const stranger = await harness.user("faculty-stranger-reader");
    const finished = await stranger.mutate("PUT", `/v1/plans/${planId}/days/1/faculties/see`);
    assert.equal(finished.statusCode, 404, finished.body);
  } finally {
    await harness.close();
  }
});

test("a faculty that isn't one of the six is refused", async () => {
  const harness = await apiHarness();
  try {
    const { reader, planId } = await startedPlan(harness, "faculty-unknown-reader");
    const refused = await reader.mutate("PUT", `/v1/plans/${planId}/days/1/faculties/smell`);
    assert.equal(refused.statusCode, 400, refused.body);
  } finally {
    await harness.close();
  }
});

test("resetting a plan clears its finished faculties", async () => {
  const harness = await apiHarness();
  try {
    const { reader, planId } = await startedPlan(harness, "faculty-reset-reader");
    await reader.mutate("PUT", `/v1/plans/${planId}/days/1/faculties/see`);
    await reader.mutate("POST", `/v1/plans/${planId}/reset`);
    const { rows } = await harness.pg.query<{ count: number }>("select count(*)::int as count from plan_faculty_progress");
    assert.equal(rows[0]?.count, 0);
  } finally {
    await harness.close();
  }
});

test("a day made before faculties has none to finish", async () => {
  const harness = await apiHarness();
  try {
    const { reader, planId } = await startedPlan(harness, "faculty-legacy-reader");
    await harness.pg.query("update plan_days set journey = null where plan_id = $1", [planId]);
    const refused = await reader.mutate("PUT", `/v1/plans/${planId}/days/1/faculties/see`);
    assert.equal(refused.json().error.code, "VALIDATION_FAILED", refused.body);
  } finally {
    await harness.close();
  }
});
