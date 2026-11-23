import assert from "node:assert/strict";
import test from "node:test";
import { z } from "zod";
import { failedFields } from "../src/generation/failed-fields.js";

const plan = z.object({ days: z.array(z.object({ title: z.string().max(5), quiz: z.object({ answer: z.string() }) })) });

test("a plan that fails its final check names the fields that failed, and never what they held", () => {
  const parsed = plan.safeParse({ days: [{ title: "A sermon's words, too long", quiz: { answer: 3 } }] });
  assert.equal(parsed.success, false);
  const named = failedFields(parsed.error!);
  assert.equal(named, "days.0.title, days.0.quiz.answer");
  assert.equal(named.includes("sermon"), false);
});

test("a plan that fails the same field twice names it once", () => {
  const twice = z.object({ title: z.string().min(10).regex(/^[a-z]+$/) });
  assert.equal(failedFields(twice.safeParse({ title: "AB" }).error!), "title");
});
