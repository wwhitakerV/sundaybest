import assert from "node:assert/strict";
import test from "node:test";
import { dayJourneySchema, planFormationSchema } from "../src/generation/journey.js";

// Plans written while interactive mode was being built (now parked) saved faculties, a closing and a voice profile.
const savedDay = {
  pointIds: ["p1"],
  alsoReferenced: [],
  readingPointIds: [["p1"]],
  faculties: [{ faculty: "see", question: "What do you see?" }],
  ending: [],
  closing: { line: "Recognize sin." },
  masterplan: { centralTeaching: "Sin reaches every part of life." },
};

test("a day saved with the parked faculties still reads, as its points and coverage only", () => {
  assert.deepEqual(dayJourneySchema.parse(savedDay), { pointIds: ["p1"], alsoReferenced: [], readingPointIds: [["p1"]] });
});

test("a plan saved with a voice profile still reads, as its points only", () => {
  const point = { id: "p1", kind: "teaching", statement: "Sin reaches every part of life.", block: 3, startSeconds: 60 };
  assert.deepEqual(planFormationSchema.parse({ points: [point], voice: { summary: "Direct." } }), { points: [point] });
});
