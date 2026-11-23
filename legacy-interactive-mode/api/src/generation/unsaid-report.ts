import { kindOfWord } from "./word-bank.js";

/** One recorded call: its stage ("see 1"), whether it was used, and why not. */
export interface AttemptRow {
  stage: string;
  outcome: string;
  error: string | null;
}

type WordCounts = Record<string, Record<string, number>>;

export interface StageWords {
  stage: string;
  tries: number;
  /** Tries thrown out for using a word the preacher never said. */
  rejectedForWords: number;
  /** How many outside words each of those tries used. */
  outsidePerTry: number[];
  /** Each part of speech's outside words, with how many tries used each. */
  words: WordCounts;
}

export interface UnsaidWordsReport {
  stages: StageWords[];
  totals: { tries: number; rejectedForWords: number; words: Record<string, Array<{ word: string; times: number }>> };
}

const NEVER_SAID = /uses words the preacher never said \(([^)]*)\)/;

/** A rejection's outside words, by part of speech: "nouns: a, b; verbs: c" read back into lists. */
function outsideOf(error: string | null): Record<string, string[]> | null {
  const listed = error ? NEVER_SAID.exec(error)?.[1] : undefined;
  if (!listed) return null;
  // Older rejections listed the words plainly; each is filed by the part of speech it reads as on its own.
  if (!listed.includes(": ")) {
    const filed: Record<string, string[]> = {};
    for (const word of listed.split(", ").filter(Boolean)) (filed[kindOfWord(word)] ??= []).push(word);
    return filed;
  }
  return Object.fromEntries(listed.split("; ").map((part) => {
    const [kind, words] = part.split(": ");
    return [kind!, (words ?? "").split(", ").filter(Boolean)];
  }));
}

/**
 * How far the stage writers strayed from the preacher's words: for each stage,
 * its tries, how many were thrown out for words, how many outside words each
 * of those used, and the words themselves by part of speech; then the run's
 * totals, each list ranked by how often its words came up.
 */
export function unsaidWordsReport(rows: readonly AttemptRow[]): UnsaidWordsReport {
  const stages = new Map<string, StageWords>();
  const totals: WordCounts = {};
  for (const row of rows.filter((one) => one.stage !== "total")) {
    const stage = stages.get(row.stage) ?? { stage: row.stage, tries: 0, rejectedForWords: 0, outsidePerTry: [], words: {} };
    stages.set(row.stage, stage);
    stage.tries += 1;
    const outside = row.outcome === "rejected" ? outsideOf(row.error) : null;
    if (!outside) continue;
    stage.rejectedForWords += 1;
    stage.outsidePerTry.push(Object.values(outside).flat().length);
    for (const [kind, words] of Object.entries(outside)) {
      for (const word of words) {
        (stage.words[kind] ??= {})[word] = (stage.words[kind][word] ?? 0) + 1;
        (totals[kind] ??= {})[word] = (totals[kind][word] ?? 0) + 1;
      }
    }
  }
  const all = [...stages.values()];
  return {
    stages: all,
    totals: {
      tries: all.reduce((sum, stage) => sum + stage.tries, 0),
      rejectedForWords: all.reduce((sum, stage) => sum + stage.rejectedForWords, 0),
      words: Object.fromEntries(Object.entries(totals).map(([kind, counts]) =>
        [kind, Object.entries(counts).map(([word, times]) => ({ word, times })).sort((a, b) => b.times - a.times || a.word.localeCompare(b.word))])),
    },
  };
}
