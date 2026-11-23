import type { SermonPoint } from "./journey.js";
import type { TranscriptSegment } from "./transcript.js";

/** How long a clip may run: the thought decides, and these bound it. */
export const MOMENT_SECONDS = { least: 30, most: 90 };
/** What the editor may do to a pick: it adjusts edges, and can't cut the heart out of a clip. */
export const EDITOR_LIMITS = { startLaterSeconds: 12, endEarlierSeconds: 25, keepShare: 0.6 };
/** A clip's stretch starts this early, since a point's block can land just after its thought begins. */
export const STRETCH_SLACK_MS = 30_000;
/**
 * How far past its estimated end a clip plays: running into the next sentence
 * beats cutting off the landing. More when the captions' timing is coarse, as
 * a word's time inside a long segment is only an estimate.
 */
const END_PAD_SECONDS = { fine: 2, coarse: 5 };
const COARSE_SEGMENT_MS = 15_000;
/** More words than this per sentence end means the captions have no usable punctuation. */
const UNPUNCTUATED_WORDS = 40;

export interface SpokenWord {
  word: string;
  ms: number;
  endMs: number;
}

export interface MomentStretch {
  fromMs: number;
  toMs: number;
}

/** Word positions in a row, `first` to `last`, that a clip may not leave. */
export interface MomentRun {
  first: number;
  last: number;
}

export interface MomentLine {
  /** Its number, from 1: what the model points at. */
  n: number;
  run: number;
  first: number;
  last: number;
  ms: number;
  text: string;
}

export interface LineRange {
  startLine: number;
  endLine: number;
}

/**
 * Every spoken word with its estimated time. Captions time only whole
 * segments, so a word takes its share of its segment by length. A segment runs
 * to the next one's start, since caption durations overlap, and sounds in
 * brackets and speaker marks take no share.
 */
export function spokenWords(segments: readonly TranscriptSegment[]): SpokenWord[] {
  return segments.flatMap((segment, index) => {
    const next = segments[index + 1];
    const endMs = next && next.startMs > segment.startMs ? next.startMs : (segment.endMs ?? segment.startMs);
    const words = segment.text.replace(/\[[^\]]*\]/g, " ").split(/\s+/).filter((word) => word && word !== ">>");
    const letters = words.reduce((sum, word) => sum + word.length + 1, 0) || 1;
    let used = 0;
    return words.map((word) => {
      const ms = segment.startMs + ((endMs - segment.startMs) * used) / letters;
      used += word.length + 1;
      return { word, ms, endMs: segment.startMs + ((endMs - segment.startMs) * used) / letters };
    });
  });
}

const ABBREVIATION = /^(i\.e\.|e\.g\.|etc\.|vs\.|v\.|dr\.|mr\.|mrs\.|ms\.|st\.|rev\.|[a-z]\.)$/i;

/** A sentence ends on . ? or !, unless that's an abbreviation or the next word carries on in lower case. */
function endsSentence(word: string, next: string | undefined): boolean {
  if (!/[.?!]["”’)]?$/.test(word) || ABBREVIATION.test(word)) return false;
  return !next || !/^["“‘(]?[a-z]/.test(next);
}

/** Whether the captions mark their sentences: some sermons' have no punctuation at all. */
export function hasPunctuation(words: readonly SpokenWord[]): boolean {
  const ends = words.filter((word, index) => endsSentence(word.word, words[index + 1]?.word)).length;
  return ends > 0 && words.length / ends < UNPUNCTUATED_WORDS;
}

/** The stretches of the sermon a day's points are made in: each from its block to the next point's, by where they fall in the sermon. */
export function stretchesOf(pointIds: readonly string[], points: readonly SermonPoint[], blocks: readonly TranscriptSegment[], slackMs = STRETCH_SLACK_MS): MomentStretch[] {
  const timed = points.filter((point) => point.block !== null).sort((a, b) => a.block! - b.block!);
  return timed.filter((point) => pointIds.includes(point.id)).flatMap((point) => {
    const start = blocks[point.block! - 1];
    if (!start) return [];
    const next = timed.find((other) => other.block! > point.block!);
    const end = next ? blocks[next.block! - 1] : undefined;
    return [{ fromMs: Math.max(start.startMs - slackMs, 0), toMs: end ? end.startMs : Number.MAX_SAFE_INTEGER }];
  });
}

/** The words inside those stretches, in runs: stretches that touch make one, and a clip stays in one. */
export function runsOf(words: readonly SpokenWord[], stretches: readonly MomentStretch[]): MomentRun[] {
  const runs: MomentRun[] = [];
  words.forEach((word, index) => {
    if (!stretches.some((stretch) => word.ms >= stretch.fromMs && word.ms < stretch.toMs)) return;
    const open = runs.at(-1);
    if (open && open.last === index - 1) open.last = index;
    else runs.push({ first: index, last: index });
  });
  return runs;
}

/**
 * Numbered lines of those words, for a model to point at: sentences by the
 * captions' punctuation, or by `sentenceStarts` (word positions) when they
 * have none. The words are never changed.
 */
export function linesOf(words: readonly SpokenWord[], runs: readonly MomentRun[], sentenceStarts: readonly number[] | null): MomentLine[] {
  const starts = sentenceStarts ? new Set(sentenceStarts) : null;
  const lines: MomentLine[] = [];
  runs.forEach((run, runIndex) => {
    let first = run.first;
    for (let at = run.first; at <= run.last; at++) {
      const closes = at === run.last || (starts ? starts.has(at + 1) : endsSentence(words[at]!.word, words[at + 1]?.word));
      if (!closes) continue;
      lines.push({ n: lines.length + 1, run: runIndex, first, last: at, ms: words[first]!.ms,
        text: words.slice(first, at + 1).map((word) => word.word).join(" ") });
      first = at + 1;
    }
  });
  return lines;
}

const startMsOf = (lines: readonly MomentLine[], n: number) => lines[n - 1]!.ms;
function endMsOf(lines: readonly MomentLine[], words: readonly SpokenWord[], n: number): number {
  const last = lines[n - 1]!.last;
  return words[last + 1]?.ms ?? words[last]!.endMs;
}

/** A clip's times: from its first line's start to the next line's, plus `padSeconds`, which doesn't count towards `seconds`. */
export function clipTimes(lines: readonly MomentLine[], words: readonly SpokenWord[], startLine: number, endLine: number, padSeconds: number) {
  const startMs = startMsOf(lines, startLine);
  const endMs = endMsOf(lines, words, endLine);
  return { startSeconds: Math.floor(startMs / 1000), endSeconds: Math.ceil(endMs / 1000) + padSeconds, seconds: Math.round((endMs - startMs) / 1000) };
}

/** How far past its estimated end a sermon's clips play, by how fine its captions' timing is. */
export function endPadSeconds(segments: readonly TranscriptSegment[]): number {
  const gaps = segments.slice(1).map((segment, index) => segment.startMs - segments[index]!.startMs).sort((a, b) => a - b);
  return (gaps[gaps.length >> 1] ?? 0) > COARSE_SEGMENT_MS ? END_PAD_SECONDS.coarse : END_PAD_SECONDS.fine;
}

/** Why a clip can't stand, or null: lines that don't exist, across a gap, or too long or short. */
export function momentProblem(name: string, range: LineRange, lines: readonly MomentLine[], words: readonly SpokenWord[]): string | null {
  const first = lines[range.startLine - 1];
  const last = lines[range.endLine - 1];
  if (!first || !last || range.endLine < range.startLine) return `${name} must use line numbers from task.lines, its start before its end`;
  if (first.run !== last.run) return `${name} crosses a gap between two parts of the sermon`;
  const { seconds } = clipTimes(lines, words, range.startLine, range.endLine, 0);
  if (seconds < MOMENT_SECONDS.least || seconds > MOMENT_SECONDS.most) return `${name} runs ${seconds} seconds; it must run ${MOMENT_SECONDS.least} to ${MOMENT_SECONDS.most}`;
  return null;
}

/** Why an edit goes too far from what was picked, or null. */
export function editProblem(name: string, pick: LineRange, edit: LineRange, lines: readonly MomentLine[], words: readonly SpokenWord[]): string | null {
  const [pickStart, pickEnd] = [startMsOf(lines, pick.startLine), endMsOf(lines, words, pick.endLine)];
  const [editStart, editEnd] = [startMsOf(lines, edit.startLine), endMsOf(lines, words, edit.endLine)];
  const later = Math.round((editStart - pickStart) / 1000);
  if (later > EDITOR_LIMITS.startLaterSeconds) return `${name}'s start moved ${later} seconds later; at most ${EDITOR_LIMITS.startLaterSeconds}`;
  const earlier = Math.round((pickEnd - editEnd) / 1000);
  if (earlier > EDITOR_LIMITS.endEarlierSeconds) return `${name}'s end moved ${earlier} seconds earlier; at most ${EDITOR_LIMITS.endEarlierSeconds}`;
  const kept = (Math.min(pickEnd, editEnd) - Math.max(pickStart, editStart)) / (pickEnd - pickStart);
  return kept < EDITOR_LIMITS.keepShare ? `${name} lost too much of what was picked` : null;
}

/** Whether two clips share any line. */
export function rangesOverlap(a: LineRange, b: LineRange): boolean {
  return a.startLine <= b.endLine && b.startLine <= a.endLine;
}
