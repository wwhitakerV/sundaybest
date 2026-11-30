import assert from "node:assert/strict";
import test from "node:test";
import {
  getPlanResponseSchema,
  quickChecksResponseSchema,
  startQuizAttemptResponseSchema,
} from "../src/contracts/index.js";
import { apiHarness } from "./fixtures/api-harness.js";

test("a finished Quick Check's questions, recalled, carry why their answer is right", async () => {
  const harness = await apiHarness();
  try {
    const reader = await harness.user("recall-reader");
    const sermonId = await harness.resolveSermon(reader);
    const created = await reader.mutate("POST", "/v1/plans", {
      sermonId,
      lengthDays: 1,
      quickCheckEnabled: true,
    });
    const { planId } = created.json() as { planId: string };
    await harness.worker.runOnce();
    assert.equal((await reader.mutate("POST", `/v1/plans/${planId}/start`)).statusCode, 200);
    for (const step of ["read", "scripture", "reflect", "pray"]) {
      const done = await reader.mutate("PUT", `/v1/plans/${planId}/days/1/steps/${step}`, { step });
      assert.equal(done.statusCode, 200, done.body);
    }
    const plan = getPlanResponseSchema.parse((await reader.get(`/v1/plans/${planId}`)).json()).plan;
    const quizId = plan.days[0]!.quickCheckId!;
    const started = await reader.mutate("POST", `/v1/quizzes/${quizId}/attempts`);
    const session = startQuizAttemptResponseSchema.parse(started.json());
    for (const question of session.quiz.questions) {
      const answered = await reader.mutate("POST", `/v1/quiz-attempts/${session.attempt.id}/answers`, {
        questionId: question.id,
        choiceId: question.choices[0]!.id,
      });
      assert.equal(answered.statusCode, 200, answered.body);
    }
    const finished = await reader.mutate("POST", `/v1/quiz-attempts/${session.attempt.id}/complete`);
    assert.equal(finished.statusCode, 200, finished.body);

    const recalled = quickChecksResponseSchema.parse((await reader.get("/v1/me/quick-checks")).json());
    const { rows } = await harness.pg.query<{ id: string; explanation: string | null }>(
      "select id, explanation from quiz_questions where quiz_id = $1",
      [quizId],
    );
    const stored = new Map(rows.map((row) => [row.id, row.explanation]));
    const questions = recalled.quickChecks[0]!.questions;
    assert.ok(questions.length > 0);
    for (const question of questions) assert.equal(question.explanation, stored.get(question.id));
    assert.ok(questions.some((question) => question.explanation !== null));
  } finally {
    await harness.close();
  }
});
