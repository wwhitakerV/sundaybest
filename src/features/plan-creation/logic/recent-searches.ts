import { looksLikeLink } from "./sermon-link";
import { normalizeSermonSearchQuery, SERMON_SEARCH_MIN_CHARACTERS } from "./sermon-search";

/** The most recent searches New Plan shows. */
const MOST = 5;

/**
 * The reader's recent searches with one more: newest first, as typed (its spaces
 * tidied), kept once however it was cased or spaced, the five latest. Words too short to search, and
 * links (pasted, not searched), leave the list as it was.
 */
export function rememberSearch(recent: readonly string[], query: string): readonly string[] {
  const term = normalizeSermonSearchQuery(query);
  if (term.length < SERMON_SEARCH_MIN_CHARACTERS || looksLikeLink(term)) return recent;
  const same = term.toLowerCase();
  const others = recent.filter((kept) => normalizeSermonSearchQuery(kept).toLowerCase() !== same);
  return [term, ...others].slice(0, MOST);
}
