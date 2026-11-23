import assert from "node:assert/strict";
import test from "node:test";
import { getPlanResponseSchema } from "../src/contracts/index.js";
import { apiHarness } from "./fixtures/api-harness.js";

test("a day's Quick Check standing says what it covers before it's started, no question text", async () => {
  const harness = await apiHarness();
  try {
    const reader = await harness.user("breakdown-reader");
    const sermonId = await harness.resolveSermon(reader);
    const created = await reader.mutate("POST", "/v1/plans", {
      sermonId,
      lengthDays: 1,
      quickCheckEnabled: true,
    });
    const { planId } = created.json() as { planId: string };
    await harness.worker.runOnce();

    const plan = getPlanResponseSchema.parse((await reader.get(`/v1/plans/${planId}`)).json()).plan;
    const standing = plan.days[0]!.quickCheck!;
    assert.equal(standing.status, "notStarted");

    const { rows } = await harness.pg.query<{
      kind: string;
      source: string;
      scripture_reference: string | null;
    }>(
      "select kind, source, scripture_reference from quiz_questions where quiz_id = $1 order by position",
      [standing.id],
    );
    // By chapter only: a verse would say which one a finish-the-verse question blanks.
    const references = [
      ...new Set(
        rows.flatMap((row) =>
          row.scripture_reference ? [row.scripture_reference.split(":")[0]!.trim()] : [],
        ),
      ),
    ];
    assert.deepEqual(standing.breakdown, {
      sermon: rows.filter((row) => row.source === "sermon").length,
      scripture: rows.filter((row) => row.source === "scripture").length,
      finishTheVerse: rows.filter((row) => row.kind === "finishTheVerse").length,
      scriptureReferences: references,
    });
    assert.equal(standing.breakdown.sermon + standing.breakdown.scripture, standing.questionCount);
    assert.ok(
      standing.breakdown.scriptureReferences.every((reference) => !reference.includes(":")),
    );
  } finally {
    await harness.close();
  }
});
