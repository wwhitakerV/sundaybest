import type { SermonSearchResult } from "../data/search-sermons";

/** Lower-cased, its spaces collapsed. */
function normalise(text: string): string {
  return text.toLowerCase().replace(/\s+/g, " ").trim();
}

/** Whether `phrase` stands as whole words in `text` (both normalised). The server's trending matches the same way (`api/src/services/discover-service.ts`). */
function namesInWholeWords(text: string, phrase: string): boolean {
  let at = text.indexOf(phrase);
  while (at >= 0) {
    const before = text[at - 1];
    const after = text[at + phrase.length];
    if (!(before && /[\p{L}\p{N}]/u.test(before)) && !(after && /[\p{L}\p{N}]/u.test(after))) {
      return true;
    }
    at = text.indexOf(phrase, at + 1);
  }
  return false;
}

/**
 * New Plan's For you (ADR 0061), worked out on the phone from what it already
 * holds, so nothing about the reader is sent: sermons from the churches of
 * their plans first, then ones their recent searches name in whole words,
 * leaving out the sermons they've used. Library order (newest first) within
 * each; the shelf's size is `arrangeShelves`'.
 */
export function forYou({
  library,
  churches,
  searches,
  usedIds,
}: {
  library: readonly SermonSearchResult[];
  churches: readonly string[];
  searches: readonly string[];
  usedIds: readonly string[];
}): SermonSearchResult[] {
  const used = new Set(usedIds);
  const theirChurches = new Set(churches.map(normalise).filter(Boolean));
  const phrases = searches.map(normalise).filter(Boolean);
  const unused = library.filter((result) => !used.has(result.id));

  const fromChurches = unused.filter(
    ({ sermon }) => sermon.church !== null && theirChurches.has(normalise(sermon.church)),
  );
  const named = unused.filter(({ sermon }) => {
    const text = normalise(`${sermon.title} ${sermon.church ?? ""}`);
    return phrases.some((phrase) => namesInWholeWords(text, phrase));
  });
  return [...new Set([...fromChurches, ...named])];
}
