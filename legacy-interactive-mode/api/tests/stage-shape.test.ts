import assert from "node:assert/strict";
import test from "node:test";
import { actionProblem, firstPersonProblem, paragraphsProblem, positionLineProblem, questionProblem } from "../src/generation/stage-shape.js";

test("a short question asking one thing passes", () => {
  assert.equal(questionProblem("Where have you underestimated sin in your life?"), null);
});

test("a question asking two things is refused", () => {
  assert.match(questionProblem("Where are you proud? And why?")!, /asks more than one question/);
});

test("a question that isn't a question is refused", () => {
  assert.match(questionProblem("Put these events in order.")!, /isn't a question/);
});

test("a long question passes: length is the writer's call", () => {
  assert.equal(questionProblem(`Where ${"really ".repeat(14)}are you?`), null);
});

test("feedback in the right number of short paragraphs passes", () => {
  assert.equal(paragraphsProblem(["Sin affects what you think.", "Guard your desires."], { least: 2, most: 3 }), null);
});

test("feedback with too few or too many paragraphs is refused", () => {
  assert.match(paragraphsProblem(["Only one."], { least: 2, most: 3 })!, /needs 2 to 3 paragraphs/);
  assert.match(paragraphsProblem(["One.", "Two.", "Three.", "Four."], { least: 2, most: 3 })!, /needs 2 to 3 paragraphs/);
});

test("long paragraphs pass: only their count is checked", () => {
  assert.equal(paragraphsProblem(["Short.", "Long ".repeat(80)], { least: 2, most: 3 }), null);
});

test("an option's line speaks in the reader's own voice", () => {
  for (const line of ["My confidence in being a good person.", "What I secretly desire.", "How I treat others."]) assert.equal(firstPersonProblem(line), null);
  assert.match(firstPersonProblem("Confidence in being good.")!, /isn't in the reader's own voice/);
});

test("an Examine position starts with I", () => {
  for (const line of ["I become resentful or feel unappreciated.", "I'm learning to serve without expecting recognition.", "I've confessed it and begun resisting it."]) {
    assert.equal(positionLineProblem(line), null);
  }
  assert.match(positionLineProblem("My pride shows when I'm overlooked.")!, /doesn't start with "I"/);
});

test("a Do action is a short command", () => {
  assert.equal(actionProblem("Serve someone privately."), null);
  assert.match(actionProblem("You could serve someone.")!, /doesn't start with a verb/);
  assert.equal(actionProblem("Give someone else all of the credit for the work today."), null);
});

test("a question's wording isn't judged: yes-or-no, worksheet, church words and two answers all pass", () => {
  for (const text of ["Do you trust Him?", "Which response best describes your relationship with sin?",
    "How will reverence for God change your response?", "Do you serve God or yourself?"]) {
    assert.equal(questionProblem(text), null, text);
  }
});

test("a long first-person line and a long position still pass", () => {
  assert.equal(firstPersonProblem(`My ${"very ".repeat(20)}long admission.`), null);
  assert.equal(positionLineProblem(`I ${"really ".repeat(20)}try.`), null);
});
