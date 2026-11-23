import assert from "node:assert/strict";
import test from "node:test";
import { completedStudyStepsSchema, getPlanResponseSchema } from "../src/contracts/index.js";
import { apiHarness } from "./fixtures/api-harness.js";

type Harness = Awaited<ReturnType<typeof apiHarness>>;

/** A reader with a one-day plan, started, its Quick Check on. */
async function started(harness: Harness, installationId: string) {
  const reader = await harness.user(installationId);
  const sermonId = await harness.resolveSermon(reader);
  const created = await reader.mutate("POST", "/v1/plans", {
    sermonId,
    lengthDays: 1,
    quickCheckEnabled: true,
  });
  const { planId } = created.json() as { planId: string };
  await harness.worker.runOnce();
  assert.equal((await reader.mutate("POST", `/v1/plans/${planId}/start`)).statusCode, 200);
  const plan = getPlanResponseSchema.parse((await reader.get(`/v1/plans/${planId}`)).json()).plan;
  const step = (name: string) =>
    reader.mutate("PUT", `/v1/plans/${planId}/days/1/steps/${name}`, { step: name });
  return { reader, planId, quizId: plan.days[0]!.quickCheckId!, step };
}

test("a day's steps record in any order, coming back in the study's order", async () => {
  const harness = await apiHarness();
  try {
    const { step } = await started(harness, "any-order-reader");

    assert.equal((await step("pray")).statusCode, 200);
    const read = await step("read");
    assert.equal(read.statusCode, 200, read.body);
    assert.deepEqual((read.json() as { completedSteps: string[] }).completedSteps, [
      "read",
      "pray",
    ]);
  } finally {
    await harness.close();
  }
});

test("a step recorded twice is still recorded once", async () => {
  const harness = await apiHarness();
  try {
    const { step } = await started(harness, "twice-reader");

    await step("read");
    const again = await step("read");
    assert.equal(again.statusCode, 200);
    assert.deepEqual((again.json() as { completedSteps: string[] }).completedSteps, ["read"]);
  } finally {
    await harness.close();
  }
});

test("the Quick Check waits for Devotion, Scripture and Pray", async () => {
  const harness = await apiHarness();
  try {
    const { reader, quizId, step } = await started(harness, "quiz-gate-reader");

    await step("read");
    await step("pray");
    const early = await reader.mutate("POST", `/v1/quizzes/${quizId}/attempts`);
    assert.equal(early.statusCode, 409, early.body);
  } finally {
    await harness.close();
  }
});

test("the Quick Check opens with Reflect left undone — it's optional", async () => {
  const harness = await apiHarness();
  try {
    const { reader, quizId, step } = await started(harness, "optional-reflect-reader");

    for (const name of ["read", "scripture", "pray"]) await step(name);
    const attempt = await reader.mutate("POST", `/v1/quizzes/${quizId}/attempts`);
    assert.equal(attempt.statusCode, 200, attempt.body);
  } finally {
    await harness.close();
  }
});

test("a day finishes with Reflect left undone, once its Quick Check is done", async () => {
  const harness = await apiHarness();
  try {
    const { reader, planId, quizId, step } = await started(harness, "finish-reader");

    for (const name of ["read", "scripture", "pray"]) await step(name);
    const attempt = await reader.mutate("POST", `/v1/quizzes/${quizId}/attempts`);
    const session = attempt.json() as {
      attempt: { id: string };
      quiz: { questions: { id: string; choices: { id: string }[] }[] };
    };
    for (const question of session.quiz.questions) {
      await reader.mutate("POST", `/v1/quiz-attempts/${session.attempt.id}/answers`, {
        questionId: question.id,
        choiceId: question.choices[0]!.id,
      });
    }
    await reader.mutate("POST", `/v1/quiz-attempts/${session.attempt.id}/complete`);

    const done = await reader.mutate("POST", `/v1/plans/${planId}/days/1/complete`);
    assert.equal(done.statusCode, 200, done.body);
  } finally {
    await harness.close();
  }
});

test("completed steps read in the study's order, any of them skipped, never repeated", () => {
  assert.ok(completedStudyStepsSchema.safeParse(["read", "scripture", "pray"]).success);
  assert.ok(!completedStudyStepsSchema.safeParse(["pray", "read"]).success);
  assert.ok(!completedStudyStepsSchema.safeParse(["read", "read"]).success);
});

test("a day's steps can't be recorded before the day before it is finished", async () => {
  const harness = await apiHarness();
  try {
    const reader = await harness.user("day-lock-reader");
    const sermonId = await harness.resolveSermon(reader);
    const created = await reader.mutate("POST", "/v1/plans", {
      sermonId,
      lengthDays: 2,
      quickCheckEnabled: false,
    });
    const { planId } = created.json() as { planId: string };
    await harness.worker.runOnce();
    assert.equal((await reader.mutate("POST", `/v1/plans/${planId}/start`)).statusCode, 200);

    const early = await reader.mutate("PUT", `/v1/plans/${planId}/days/2/steps/read`, {
      step: "read",
    });
    assert.equal(early.statusCode, 409, early.body);
    assert.equal((early.json() as { error: { code: string } }).error.code, "DAY_LOCKED");
  } finally {
    await harness.close();
  }
});

test("another reader can't record a step on someone else's plan", async () => {
  const harness = await apiHarness();
  try {
    const { planId } = await started(harness, "owner-reader");
    const stranger = await harness.user("stranger-reader");

    const theirs = await stranger.mutate("PUT", `/v1/plans/${planId}/days/1/steps/read`, {
      step: "read",
    });
    assert.ok(theirs.statusCode >= 400 && theirs.statusCode < 500, theirs.body);
  } finally {
    await harness.close();
  }
});
