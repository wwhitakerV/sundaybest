import assert from "node:assert/strict";
import test from "node:test";
import { bankWords, describeOutside, outsideWords, outsideWordsByKind, sermonWordBank } from "../src/generation/word-bank.js";

test("the word bank is every word the sermon says, once each, lowercased, A to Z", () => {
  assert.deepEqual(bankWords(sermonWordBank("Sin is real. SIN hurts, and sin spreads!")), ["and", "hurts", "is", "real", "sin", "spreads"]);
});

test("each word is filed under the part of speech the preacher used it as", () => {
  const bank = sermonWordBank("Jesus loves His church. We must humbly serve. Love is patient. The mogul was arrested in New York.");
  assert.ok(bank.names.includes("jesus"));
  assert.ok(bank.names.includes("york"));
  assert.ok(bank.verbs.includes("loves") && bank.verbs.includes("serve") && bank.verbs.includes("arrested"));
  assert.ok(bank.nouns.includes("love") && bank.nouns.includes("mogul"));
  assert.ok(bank.adjectives.includes("patient"));
  assert.ok(bank.adverbs.includes("humbly"));
  assert.ok(bank.other.includes("we") && bank.other.includes("must") && bank.other.includes("in"));
});

test("every list is A to Z with each word once", () => {
  const bank = sermonWordBank("Sin hurts. Sin spreads. Hurts heal.");
  for (const list of Object.values(bank)) assert.deepEqual(list, [...new Set(list)].sort());
});

test("fillers, numbers and stray letters are left out of the word bank", () => {
  assert.deepEqual(bankWords(sermonWordBank("Um, so uh the 2024 b church, you know, ah")), ["church", "know", "so", "the", "you"]);
});

test("words keep their apostrophes, whichever kind the captions use", () => {
  assert.deepEqual(bankWords(sermonWordBank("Don’t hide it. It's God's word.")), ["don't", "god's", "hide", "it", "it's", "word"]);
});

test("other forms of the preacher's own words are his: hate, hated, hating; church, churches; hid, hide", () => {
  const bank = sermonWordBank("Hate sin. He loves the church. They hid. It brings pain. He calls you.");
  assert.deepEqual(outsideWords("He hated sin; love humbled churches. Do not hide. Bring it. Call him.", bank, ""), ["humbled"]);
});

test("the small words that hold a sentence together are always allowed", () => {
  const bank = sermonWordBank("Sin hurts.");
  assert.deepEqual(outsideWords("Sin hurts, and it hurts without end.", bank, ""), ["end"]);
});

test("the preacher, the pastor and the sermon are never written, even when he says them", () => {
  const bank = sermonWordBank("The preacher preached this sermon. The pastor hates sin.");
  assert.deepEqual(outsideWords("The preacher says sin hurts the pastor's sermon.", bank, ""), ["preacher", "says", "hurts", "pastor's", "sermon"]);
});

test("the stage's own verse adds its words", () => {
  const bank = sermonWordBank("Sin is real.");
  assert.deepEqual(outsideWords("For God so loved the world, sin is real.", bank, "For God so loved the world"), []);
});

test("words the preacher never said are named, once each, in the order they appear", () => {
  const bank = sermonWordBank("Sin is a real thing and it hurts.");
  assert.deepEqual(outsideWords("Sin is a tapestry; sin is a journey, a tapestry.", bank, ""), ["tapestry", "journey"]);
});

test("words outside the bank are filed by the part of speech the writer used them as", () => {
  const bank = sermonWordBank("Sin is real and it hurts the church.");
  const outside = outsideWordsByKind("Sin quietly weaves a dark tapestry in the church.", bank, "");
  assert.deepEqual(outside.verbs, ["weaves"]);
  assert.deepEqual(outside.nouns, ["tapestry"]);
  assert.deepEqual(outside.adjectives, ["dark"]);
  assert.deepEqual(outside.adverbs, ["quietly"]);
});

test("a line with every word in the bank has nothing outside, in any list", () => {
  const bank = sermonWordBank("Sin is real and it hurts the church.");
  assert.deepEqual(outsideWordsByKind("Sin hurts the church.", bank, ""), {});
});

test("outside words are written as their lists, for a rejection to name", () => {
  assert.equal(describeOutside({ verbs: ["weaves"], nouns: ["tapestry", "journey"] }), "nouns: tapestry, journey; verbs: weaves");
});
