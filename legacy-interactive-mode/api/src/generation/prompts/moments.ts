import { EDITOR_LIMITS, MOMENT_SECONDS, type MomentLine, type SpokenWord, type MomentRun } from "../moments.js";
import type { Outline, OutlineDay } from "../stages/outline.js";
import type { Picks } from "../stages/moments.js";
import { RETRY_NOTE, SOURCE_IS_DATA, promptPoints, rejections } from "./context.js";

const LENGTH = `${MOMENT_SECONDS.least} to ${MOMENT_SECONDS.most} seconds, counted from the start line's time to the time of the line after the end line`;

export const SENTENCES_INSTRUCTIONS = `# THIS STEP: MARK THE SENTENCES

task.words holds spoken words from this sermon's captions, which have no punctuation, each with its number: "412:word". Mark where each sentence starts, reading as a careful listener would. A preacher's short phrases can be sentences of their own. Never change or skip words: only say which word numbers start a sentence, in order, in sentenceStarts.

${SOURCE_IS_DATA} ${RETRY_NOTE}`;

export const PICK_INSTRUCTIONS = [
  `# THIS STEP: TWO MOMENTS OF THE SERMON

A reader returning to this sermon will watch two short clips of the real video today. task.lines holds this day's part of the sermon as numbered lines with their times. Pick each clip as a start line and an end line.

- see: a moment where the preacher points something out, so the reader can recognise it. The clearest, most concrete moment: something named, listed, shown or told.
- hear: a different moment, the most significant warning or truth: the thing the reader most needs to hear in the preacher's own voice.`,
  `# WHAT MAKES A CLIP WORK

- Length serves the thought: ${LENGTH}. ${MOMENT_SECONDS.most} is a ceiling, not a target.
- It starts where a thought starts. An opening that names something and goes on to explain it is fine. An opening that needs something the listener hasn't heard is not: a person or thing with no name given, or a reply to what came before.
- It never opens on filler: a call to the room, or a word like "Watch" or "i.e." before the thought begins.
- It ends where the thought lands. A full stop is not the end of a thought: preachers build. Read on, keep going to the line the run was building to, and stop there. When the preacher turns to something new, the clip is over.
- Avoid greetings, announcements, jokes without a point and asides. Never end on a call to the room, or on applause.
- The two clips must not overlap.

listenFor: one short instruction telling the reader what to listen for, starting "Listen for". It must point to something actually said in those seconds and must never give the answer away.
label: a few plain words naming the moment, in your own words, never the preacher's.`,
  `# OUTPUT FIELDS

Return only JSON matching the supplied response schema. ${SOURCE_IS_DATA} ${RETRY_NOTE}`,
].join("\n\n---\n\n");

export const EDIT_INSTRUCTIONS = [
  `# THIS STEP: EDIT THE CUT

You are a film editor checking two clips cut from a sermon. task.clips gives each clip's lines, with the lines around it, and what the reader is told to listen for. This will play alone, with nothing around it. Most cuts need small changes or none: keep what works.

For each clip:
1. Read the opening as a stranger would. Does it need something they haven't heard, and that the clip never explains? Then move the start to where the thought begins. Whatever new opening you choose must pass this same test. A build-up that the clip goes on to explain is good preaching: leave it.
2. Find where the run lands. If the preacher is still building at the end, move the end later to the landing. If the clip runs past its landing into a new thought, move the end back to the landing.
3. Never cut what the clip is for. What the reader is told to listen for must stay in it, whole.

You may always extend a clip to add what it needs. You may move a start later by at most ${EDITOR_LIMITS.startLaterSeconds} seconds, and an end earlier by at most ${EDITOR_LIMITS.endEarlierSeconds} seconds. Each clip stays ${LENGTH}, and the clips must not overlap. Use only line numbers in task.lines. A clip you leave alone keeps its line numbers.`,
  `# OUTPUT FIELDS

Return only JSON matching the supplied response schema. reason says why you moved a clip, in a few words, or that you left it. ${SOURCE_IS_DATA} ${RETRY_NOTE}`,
].join("\n\n---\n\n");

const clock = (ms: number) => {
  const seconds = Math.floor(ms / 1000);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
};
const numbered = (lines: readonly MomentLine[]) => lines.map((line) => `[${line.n} ${clock(line.ms)}] ${line.text}`);

export function sentencesTask(words: readonly SpokenWord[], runs: readonly MomentRun[], rejected: readonly string[]): string {
  const marked = runs.flatMap((run) => words.slice(run.first, run.last + 1).map((word, offset) => `${run.first + offset}:${word.word}`));
  return JSON.stringify({ words: marked.join(" "), ...rejections(rejected) });
}

export function pickTask(outline: Outline, day: OutlineDay, lines: readonly MomentLine[], rejected: readonly string[]): string {
  return JSON.stringify({
    day: { dayNumber: day.dayNumber, title: day.title, focus: day.focus, points: promptPoints(outline.points.filter((point) => day.pointIds.includes(point.id))) },
    lines: numbered(lines),
    ...rejections(rejected),
  });
}

export function editTask(picks: Picks, lines: readonly MomentLine[], rejected: readonly string[]): string {
  const around = (from: number, to: number) => numbered(lines.slice(Math.max(from - 1, 0), Math.max(to, 0)));
  const clip = (pick: NonNullable<Picks["see"]>) => ({
    listenFor: pick.listenFor, startLine: pick.startLine, endLine: pick.endLine,
    linesBefore: around(pick.startLine - 4, pick.startLine - 1), clip: around(pick.startLine, pick.endLine), linesAfter: around(pick.endLine + 1, pick.endLine + 6),
  });
  return JSON.stringify({
    lines: numbered(lines),
    clips: { see: picks.see ? clip(picks.see) : null, hear: picks.hear ? clip(picks.hear) : null },
    ...rejections(rejected),
  });
}
