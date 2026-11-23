/** Words a line reads badly ending on: they belong with what follows ("of Sin"). */
const SMALL_WORDS = new Set([
  "a",
  "an",
  "and",
  "as",
  "at",
  "but",
  "by",
  "for",
  "from",
  "in",
  "nor",
  "of",
  "on",
  "or",
  "the",
  "to",
  "with",
]);
/**
 * What each fault costs, against unevenness of up to about one per line: a
 * last line of one word most, a line ending on a small word some, and a line
 * wider than the one below it only enough to settle a near tie, so the
 * shape stands on its wider line.
 */
const COST = { lastWordAlone: 1, smallWordEnding: 0.15, widerAbove: 0.02 };

/** Every way of cutting `count` words into `lines` lines, as the index each line after the first starts at. */
function cutsOf(count: number, lines: number, from = 1): number[][] {
  if (lines === 1) return [[]];
  const cuts: number[][] = [];
  for (let at = from; at <= count - lines + 1; at += 1) {
    for (const rest of cutsOf(count, lines - 1, at + 1)) cuts.push([at, ...rest]);
  }
  return cuts;
}

/**
 * A title's words set in as few lines as fit `room` (points), broken where
 * the lines come out most even — none ending on a small word or leaving one
 * word alone at the foot, where it can be helped. `widths` is each word's
 * width and `space` a space's. Null if it won't fit in `mostLines`: a word
 * wider than the room, or too many words.
 */
export function balancedLines(
  words: readonly string[],
  widths: readonly number[],
  space: number,
  room: number,
  mostLines: number,
): string[] | null {
  if (words.length === 0 || widths.some((width) => width > room)) return null;
  const widthOf = (start: number, end: number) =>
    widths.slice(start, end).reduce((sum, width) => sum + width, 0) + space * (end - start - 1);

  for (let lines = 1; lines <= Math.min(mostLines, words.length); lines += 1) {
    let best: { cut: number[]; cost: number } | null = null;
    for (const cut of cutsOf(words.length, lines)) {
      const starts = [0, ...cut];
      const ends = [...cut, words.length];
      const lengths = starts.map((start, i) => widthOf(start, ends[i]!));
      if (lengths.some((length) => length > room)) continue;
      const mean = lengths.reduce((sum, length) => sum + length, 0) / lines;
      let cost = lengths.reduce((sum, length) => sum + ((length - mean) / room) ** 2, 0);
      if (lines > 1 && words.length > lines && ends.at(-1)! - starts.at(-1)! === 1) {
        cost += COST.lastWordAlone;
      }
      ends.slice(0, -1).forEach((end, i) => {
        if (SMALL_WORDS.has(words[end - 1]!.toLowerCase())) cost += COST.smallWordEnding;
        if (lengths[i]! > lengths[i + 1]!) cost += COST.widerAbove;
      });
      if (!best || cost < best.cost) best = { cut, cost };
    }
    if (best) {
      const starts = [0, ...best.cut];
      const ends = [...best.cut, words.length];
      return starts.map((start, i) => words.slice(start, ends[i]).join(" "));
    }
  }
  return null;
}
