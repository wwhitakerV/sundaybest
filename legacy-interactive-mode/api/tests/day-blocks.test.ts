import assert from "node:assert/strict";
import test from "node:test";
import { dayBlocks } from "../src/generation/day-blocks.js";
import type { SermonPoint } from "../src/generation/journey.js";

const point = (id: string, block: number | null): SermonPoint => ({ id, kind: "teaching", statement: `${id} says something.`, block, startSeconds: null });
const points = [point("p1", 2), point("p2", 5), point("p3", 9), point("p4", null)];

test("a day's blocks run from each of its points to the next point the sermon makes", () => {
  assert.deepEqual(dayBlocks(["p1", "p2"], points, 12), [2, 3, 4, 5, 6, 7, 8]);
});

test("the last point's stretch runs to the end of the sermon", () => {
  assert.deepEqual(dayBlocks(["p3"], points, 12), [9, 10, 11, 12]);
});

test("a point the sermon gave no block adds none", () => {
  assert.deepEqual(dayBlocks(["p4"], points, 12), []);
});

test("points out of order still give each block once, in order", () => {
  assert.deepEqual(dayBlocks(["p3", "p1"], points, 12), [2, 3, 4, 9, 10, 11, 12]);
});
