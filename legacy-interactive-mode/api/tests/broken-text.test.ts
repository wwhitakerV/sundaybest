import assert from "node:assert/strict";
import test from "node:test";
import { brokenTextProblem } from "../src/generation/broken-text.js";

test("a finished paragraph passes", () => {
  assert.equal(brokenTextProblem("Sin is not harmless. Bring it into the light.", { paragraph: true }), null);
  assert.equal(brokenTextProblem("Where do you see it?", { paragraph: true }), null);
  assert.equal(brokenTextProblem("Jesus said, “Follow me.”", { paragraph: true }), null);
});

test("a paragraph cut off mid-sentence is refused", () => {
  assert.match(brokenTextProblem("Speak honestly before God, and let your conduct", { paragraph: true })!, /stops mid-sentence/);
  assert.match(brokenTextProblem("…heartache, and frustration, including", { paragraph: true })!, /stops mid-sentence/);
});

test("text with a piece of JSON in it is refused", () => {
  for (const text of ["Let your conduct reflection:null,", "He spoke plainly. \"answer\": [", "Keep going. null,"]) {
    assert.match(brokenTextProblem(text)!, /JSON/, text);
  }
});

test("text with characters from another script is refused", () => {
  assert.match(brokenTextProblem("removing whatever enables unrep更 sin.")!, /characters from another script/);
});

test("a starter or label, which has no closing punctuation, isn't held to a full stop", () => {
  assert.equal(brokenTextProblem("I need to lay down"), null);
});

test("ordinary words that look like JSON words pass", () => {
  assert.equal(brokenTextProblem("Nothing you do can make it null and void. True faith obeys.", { paragraph: true }), null);
});
