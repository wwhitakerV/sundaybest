import assert from "node:assert/strict";
import test from "node:test";
import { withoutStrayQuotes } from "../src/generation/story/stray-quotes.js";

test("a closing quote mark that nothing opened is dropped", () => {
  assert.equal(withoutStrayQuotes("a hundredfold, sixtyfold, or thirtyfold.”"), "a hundredfold, sixtyfold, or thirtyfold.");
});

test("an opening quote mark that never closes is dropped", () => {
  assert.equal(withoutStrayQuotes("“Come to Me, all you who are weary,"), "Come to Me, all you who are weary,");
});

test("quotes that open and close are kept", () => {
  const verse = "Then Jesus came to them and said, “All authority is Mine.” And He left.";
  assert.equal(withoutStrayQuotes(verse), verse);
});

test("a stray mark is dropped while a whole quote beside it is kept", () => {
  assert.equal(withoutStrayQuotes("He said, “Go.” They went.”"), "He said, “Go.” They went.");
});

test("apostrophes and single marks are left alone", () => {
  const verse = "the Lord’s word, ‘Rise.’";
  assert.equal(withoutStrayQuotes(verse), verse);
});
