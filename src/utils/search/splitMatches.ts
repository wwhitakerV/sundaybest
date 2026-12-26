import { normalizeSearch } from "./normalizeSearch";

/** A run of a line, and whether it's the words searched. */
export type MatchPart = { text: string; match: boolean };

/** A line cut into runs, each marked whether it's the words searched — every place they appear, in any case. */
export function splitMatches(line: string, words: string): MatchPart[] {
  const needle = normalizeSearch(words);
  const haystack = line.toLowerCase();
  // A letter whose lower case is longer would shift every run after it: leave the line whole.
  if (needle.length === 0 || haystack.length !== line.length) {
    return [{ text: line, match: false }];
  }

  const parts: MatchPart[] = [];
  let from = 0;
  for (
    let at = haystack.indexOf(needle);
    at !== -1;
    at = haystack.indexOf(needle, at + needle.length)
  ) {
    if (at > from) parts.push({ text: line.slice(from, at), match: false });
    parts.push({ text: line.slice(at, at + needle.length), match: true });
    from = at + needle.length;
  }
  if (from < line.length) parts.push({ text: line.slice(from), match: false });
  return parts;
}
