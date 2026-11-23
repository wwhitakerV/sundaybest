/**
 * A faculty's text cut into pages that fit the screen at one size: a block
 * that fits stays whole; one that doesn't is cut at its sentences, a sentence
 * too long at its clauses, and a clause too long in half, by words. Nothing's
 * ever changed or lost: its pages joined back are its words exactly.
 */

/** Words whose full stop doesn't end a sentence: Scripture's abbreviations, and titles. */
const ABBREVIATIONS = new Set(
  "v vv cf etc eg ie dr mr mrs ms st gen ex exod lev num deut josh judg sam kgs chr neh esth ps pss prov eccl isa jer lam ezek dan hos mic nah hab zeph hag zech mal matt mk lk jn rom cor gal eph phil col thess tim tit phlm heb jas pet rev".split(
    " ",
  ),
);
/** The room a gap between two paragraphs takes on a page (lines). */
const PARAGRAPH_GAP = 1;

/** One piece of a block: its words, its lines, and which of the block's parts it's from. */
type Unit = { text: string; lines: number; part: number };

/** A page: its paragraphs. */
export type FacultyPage = readonly string[];

/** A block's text cut into its sentences. */
export function sentencesOf(text: string): string[] {
  const words = text.trim().split(/\s+/);
  const sentences: string[] = [];
  let current: string[] = [];
  words.forEach((word, i) => {
    current.push(word);
    const ended = /[.!?]["'”’)\]]*$/.test(word);
    const bare = word.replace(/[^A-Za-z]/g, "").toLowerCase();
    const next = words[i + 1];
    if (!ended || next === undefined) return;
    if (word.endsWith(".") && ABBREVIATIONS.has(bare)) return;
    if (/^[a-z]/.test(next)) return;
    sentences.push(current.join(" "));
    current = [];
  });
  if (current.length > 0) sentences.push(current.join(" "));
  return sentences;
}

/** A sentence cut after its commas, semicolons and colons. */
export function clausesOf(sentence: string): string[] {
  const clauses: string[] = [];
  let current: string[] = [];
  for (const word of sentence.trim().split(/\s+/)) {
    current.push(word);
    if (/[,;:]$/.test(word)) {
      clauses.push(current.join(" "));
      current = [];
    }
  }
  if (current.length > 0) clauses.push(current.join(" "));
  return clauses;
}

/** Words cut in two, by count. */
function halvesOf(text: string): string[] {
  const words = text.trim().split(/\s+/);
  const middle = Math.ceil(words.length / 2);
  return [words.slice(0, middle).join(" "), words.slice(middle).join(" ")];
}

/** The lines `units[start…end)` take together on a page, with a gap wherever the part changes. */
function linesTogether(units: readonly Unit[], start: number, end: number): number {
  let lines = 0;
  for (let i = start; i < end; i += 1) {
    lines += units[i]!.lines;
    if (i > start && units[i]!.part !== units[i - 1]!.part) lines += PARAGRAPH_GAP;
  }
  return lines;
}

/** `units` grouped into the fewest pages that fit `room`, the pages as even as they can be. */
function groupedUnits(units: readonly Unit[], room: number): Unit[][] {
  const count = units.length;
  const best: ({ pages: number; cost: number; next: number } | null)[] = Array.from(
    { length: count + 1 },
    () => null,
  );
  best[count] = { pages: 0, cost: 0, next: count };
  for (let start = count - 1; start >= 0; start -= 1) {
    for (let end = start + 1; end <= count; end += 1) {
      const lines = linesTogether(units, start, end);
      // One piece always gets a page, whatever its size: nothing's ever dropped.
      if (lines > room && end > start + 1) break;
      const rest = best[end]!;
      const candidate = {
        pages: rest.pages + 1,
        // Squared, so a page far short of the room costs far more than two a little short.
        cost: rest.cost + (room - lines) ** 2,
        next: end,
      };
      const held = best[start];
      if (
        !held ||
        candidate.pages < held.pages ||
        // Even all told, the fuller page first.
        (candidate.pages === held.pages && candidate.cost <= held.cost)
      ) {
        best[start] = candidate;
      }
    }
  }
  const groups: Unit[][] = [];
  for (let at = 0; at < count; at = best[at]!.next) groups.push(units.slice(at, best[at]!.next));
  return groups;
}

/** A group of pieces as a page's paragraphs: pieces of one part run together. */
function pageOf(group: readonly Unit[]): FacultyPage {
  const paragraphs: { part: number; words: string[] }[] = [];
  for (const unit of group) {
    const last = paragraphs.at(-1);
    if (last?.part === unit.part) last.words.push(unit.text);
    else paragraphs.push({ part: unit.part, words: [unit.text] });
  }
  return paragraphs.map((paragraph) => paragraph.words.join(" "));
}

/**
 * Blocks (each a list of parts) as pages of `room` lines, given `linesOf`, how
 * many lines a run of words takes. Until every run it needs has been measured,
 * `pages` is null and `needed` says which to measure.
 */
export function paginate(
  blocks: readonly (readonly string[])[],
  room: number,
  linesOf: (text: string) => number | undefined,
): { pages: FacultyPage[] | null; needed: string[] } {
  const needed = new Set<string>();
  const known = (text: string) => {
    const lines = linesOf(text);
    if (lines === undefined) needed.add(text);
    return lines;
  };
  /** A run of words as pieces that each fit, cut only as far as it must be. */
  const piecesOf = (text: string, part: number, cut: number): Unit[] => {
    const lines = known(text);
    if (lines === undefined) return [];
    if (lines <= room) return [{ text, lines, part }];
    const words = text.trim().split(/\s+/);
    if (words.length === 1) return [{ text, lines, part }];
    const cuts = [sentencesOf, clausesOf, halvesOf];
    for (let at = cut; at < cuts.length; at += 1) {
      const pieces = cuts[at]!(text);
      if (pieces.length > 1) return pieces.flatMap((piece) => piecesOf(piece, part, at));
    }
    return piecesOf(words.join(" "), part, cuts.length - 1);
  };

  const pages: FacultyPage[] = [];
  for (const parts of blocks) {
    const whole = parts.map((text, part) => ({ text, lines: known(text), part }));
    if (whole.some((unit) => unit.lines === undefined)) continue;
    const units = whole as Unit[];
    if (linesTogether(units, 0, units.length) <= room) {
      pages.push(parts);
      continue;
    }
    const pieces = parts.flatMap((text, part) =>
      sentencesOf(text).length > 1
        ? sentencesOf(text).flatMap((sentence) => piecesOf(sentence, part, 1))
        : piecesOf(text, part, 1),
    );
    pages.push(...groupedUnits(pieces, room).map(pageOf));
  }
  return needed.size > 0 ? { pages: null, needed: [...needed] } : { pages, needed: [] };
}
