import nlp from "compromise";

/** Sounds the captions write down that aren't words. */
const FILLERS = new Set(["um", "umm", "uh", "uhm", "uhh", "er", "erm", "ah", "ahh", "hmm", "mm", "mhm", "huh"]);

/** The words of a text: lowercased, apostrophes kept inside a word and made straight, everything else a break. */
function wordsOf(text: string): string[] {
  return text.toLowerCase().replace(/[‘’]/g, "'").split(/[^a-z']+/).map((word) => word.replace(/^'+|'+$/g, "")).filter(Boolean);
}

/** The sermon's words by the part of speech the preacher used each as, every list A to Z: the vocabulary its interactive stages are written in. */
export interface WordBank {
  names: string[];
  nouns: string[];
  verbs: string[];
  adjectives: string[];
  adverbs: string[];
  /** Pronouns, prepositions, conjunctions, determiners, and helpers like "is" and "must". */
  other: string[];
}
type Kind = keyof WordBank;

/** The part of speech a tagged word is filed under. */
function kindOf(tags: readonly string[]): Kind {
  const has = (tag: string) => tags.includes(tag);
  if (has("Pronoun") || has("Auxiliary") || has("Modal") || has("Copula") || has("Preposition") || has("Conjunction") || has("Determiner")) return "other";
  if (has("Person") || has("Place") || has("Organization")) return "names";
  if (has("Verb")) return "verbs";
  if (has("Adjective")) return "adjectives";
  if (has("Adverb")) return "adverbs";
  if (has("Noun")) return "nouns";
  return "other";
}

const usable = (word: string) => !FILLERS.has(word) && (word.length > 1 || word === "a" || word === "i");

/**
 * Every word the sermon says, once each, lowercased, filed by the part of
 * speech the preacher used it as in its sentence, every list A to Z. A word he
 * used two ways is in both lists. Fillers, numbers and stray letters are left out.
 */
export function sermonWordBank(transcript: string): WordBank {
  const filed: Record<Kind, Set<string>> = { names: new Set(), nouns: new Set(), verbs: new Set(), adjectives: new Set(), adverbs: new Set(), other: new Set() };
  const sentences = nlp(transcript.replace(/[‘’]/g, "'")).json() as Array<{ terms: Array<{ text: string; tags: string[] }> }>;
  for (const term of sentences.flatMap((sentence) => sentence.terms)) {
    const kind = kindOf(term.tags);
    for (const word of wordsOf(term.text).filter(usable)) filed[kind].add(word);
  }
  return Object.fromEntries(Object.entries(filed).map(([kind, words]) => [kind, [...words].sort()])) as unknown as WordBank;
}

/** All of a word bank's words, once each, A to Z. */
export function bankWords(bank: WordBank): string[] {
  return [...new Set(Object.values(bank).flat())].sort();
}

/**
 * The small words that hold a sentence together: articles, pronouns, prepositions, conjunctions and helpers.
 * They carry no teaching of their own, so a writer may always use them.
 */
const SENTENCE_WORDS = new Set(`a an the and or but nor so yet for of to in on at by with without within from into onto upon about over under
after before during until while than then as if because though although whether not no i me my mine myself you your yours yourself
yourselves he him his himself she her hers herself it its itself we us our ours ourselves they them their theirs themselves this that
these those who whom whose which what when where why how all any each every some such own same other another more most less is am are
was were be been being have has had do does did will would shall should can could may might must let i'm i've i'll you're you've
you'll he's she's it's we're we've they're they've that's there's don't doesn't didn't isn't aren't wasn't won't can't cannot
couldn't shouldn't wouldn't haven't hasn't`.split(/\s+/));

/** Words a reader never sees, even when the preacher says them: the day teaches the truth itself, never reports on who preached it. */
const NEVER_WRITTEN = new Set(["preacher", "pastor", "sermon"]);

const rootCache = new Map<string, readonly string[]>();

/** A word and the plain forms it is a form of: hid → hide, began → begin, churches → church, humbled → humble. */
function rootsOf(word: string): readonly string[] {
  const cached = rootCache.get(word);
  if (cached) return cached;
  const base = word.replace(/'s$/, "");
  const roots = new Set([word, base]);
  const cut = (ending: string, add = "") => {
    if (base.length > ending.length + 2 && base.endsWith(ending)) roots.add(base.slice(0, -ending.length) + add);
  };
  cut("s"); cut("es"); cut("ies", "y"); cut("ed"); cut("d"); cut("ied", "y"); cut("ing"); cut("ing", "e");
  const doc = nlp(base);
  for (const root of [doc.verbs().toInfinitive().text(), doc.nouns().toSingular().text()]) if (root) roots.add(root.toLowerCase());
  const found = [...roots];
  rootCache.set(word, found);
  return found;
}

/**
 * The words of a piece of writing that aren't the preacher's, once each, in the
 * order they appear. His words are the word bank's and every other form of
 * them (hate, hated, hating); the stage's own verse adds its words; the small
 * words that hold a sentence together are always allowed. "Preacher",
 * "pastor" and "sermon" never are.
 */
export function outsideWords(text: string, bank: WordBank, verse: string): string[] {
  const allowed = new Set([...bankWords(bank), ...wordsOf(verse)].flatMap(rootsOf));
  const own = (word: string) => SENTENCE_WORDS.has(word) || rootsOf(word).some((root) => allowed.has(root));
  const banned = (word: string) => rootsOf(word).some((root) => NEVER_WRITTEN.has(root));
  return [...new Set(wordsOf(text).filter((word) => banned(word) || !own(word)))];
}

const KINDS: readonly Kind[] = ["names", "nouns", "verbs", "adjectives", "adverbs", "other"];

/**
 * The words of a piece of writing outside the word bank and the stage's verse,
 * filed by the part of speech the writer used each as, each list in the order
 * the words appear. Lists with nothing in them are left out.
 */
export function outsideWordsByKind(text: string, bank: WordBank, verse: string): Partial<WordBank> {
  const outside = new Set(outsideWords(text, bank, verse));
  const filed: Partial<Record<Kind, string[]>> = {};
  const sentences = nlp(text.replace(/[‘’]/g, "'")).json() as Array<{ terms: Array<{ text: string; tags: string[] }> }>;
  for (const term of sentences.flatMap((sentence) => sentence.terms)) {
    for (const word of wordsOf(term.text).filter((one) => outside.has(one))) {
      const kind = kindOf(term.tags);
      const list = (filed[kind] ??= []);
      if (!list.includes(word)) list.push(word);
    }
  }
  return filed;
}

/** Outside words as a rejection names them: each list with its words, in part-of-speech order. */
export function describeOutside(outside: Partial<WordBank>): string {
  return KINDS.filter((kind) => outside[kind]?.length).map((kind) => `${kind}: ${outside[kind]!.join(", ")}`).join("; ");
}

/** The part of speech a word reads as on its own, without a sentence around it. */
export function kindOfWord(word: string): Kind {
  const [term] = (nlp(word).json() as Array<{ terms: Array<{ tags: string[] }> }>).flatMap((sentence) => sentence.terms);
  return kindOf(term?.tags ?? []);
}
