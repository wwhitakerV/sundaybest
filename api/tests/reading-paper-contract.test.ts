import assert from "node:assert/strict";
import test from "node:test";

import { readingPaperSchema } from "../src/contracts/common.js";
import { updateSettingsRequestSchema } from "../src/contracts/settings.js";

test("takes the four papers as they are", () => {
  for (const paper of ["cloud", "cream", "strato", "night"]) {
    assert.equal(readingPaperSchema.parse(paper), paper);
  }
});

test("reads a paper saved before the four as its nearest", () => {
  assert.equal(readingPaperSchema.parse("white"), "cloud");
  assert.equal(readingPaperSchema.parse("ivory"), "cream");
  assert.equal(readingPaperSchema.parse("sepia"), "cream");
  assert.equal(readingPaperSchema.parse("dusk"), "night");
});

test("rejects a paper it doesn't know", () => {
  assert.equal(readingPaperSchema.safeParse("parchment").success, false);
});

test("maps an old paper in a settings change", () => {
  assert.deepEqual(updateSettingsRequestSchema.parse({ readingPaper: "ivory" }), {
    readingPaper: "cream",
  });
});
