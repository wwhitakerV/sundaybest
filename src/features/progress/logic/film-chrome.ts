import { motion, type FilmField } from "@/theme";

const { film } = motion;

/** How far through a wash its colour has reached the screen's top corners. */
const CORNERS_REACHED = 0.8;

/**
 * The colour at the screen's top, `time` into the film: the latest scene
 * whose colour has washed out to the corners (`at`), the one before it
 * (`from`), and how far the close and bars have turned from one to the
 * other (`mix`, 0–1). Worklet.
 */
function topMix(time: number, starts: readonly number[], fields: readonly FilmField[]) {
  "worklet";
  let at = 0;
  for (let index = 1; index < starts.length; index += 1) {
    if ((starts.at(index) ?? 0) + film.washMs * CORNERS_REACHED <= time) at = index;
  }
  const reachedAt = (starts.at(at) ?? 0) + film.washMs * CORNERS_REACHED;
  const mix = at === 0 ? 1 : Math.min(1, Math.max(0, (time - reachedAt) / film.chromeTintMs));
  return { from: fields.at(Math.max(0, at - 1)), to: fields.at(at), mix };
}

/**
 * How much of the close and bars drawn in `field`'s colours shows at the top,
 * `time` into the film (0–1): the colour behind them until the next has
 * washed out to the top corners, then a quick crossfade to it. Worklet.
 */
export function chromeWeight(
  field: FilmField,
  time: number,
  starts: readonly number[],
  fields: readonly FilmField[],
): number {
  "worklet";
  const { from, to, mix } = topMix(time, starts, fields);
  return (to === field ? mix : 0) + (from === field ? 1 - mix : 0);
}

/** The colour mostly at the top, `time` into the film: for what can't fade, the status bar. Worklet. */
export function topField(
  time: number,
  starts: readonly number[],
  fields: readonly FilmField[],
): FilmField {
  "worklet";
  const { from, to, mix } = topMix(time, starts, fields);
  return (mix >= 0.5 ? to : from) ?? "white";
}

/**
 * The film's bars: one for each run of scenes in the same `groups` entry —
 * a day told over several screens is one bar, filling across them all —
 * each starting with its first scene and lasting until its last ends.
 */
export function barSpans(
  groups: readonly string[],
  starts: readonly number[],
  lengths: readonly number[],
): { starts: number[]; lengths: number[] } {
  const spans: { starts: number[]; lengths: number[] } = { starts: [], lengths: [] };
  groups.forEach((group, index) => {
    const start = starts.at(index) ?? 0;
    const end = start + (lengths.at(index) ?? 0);
    const last = spans.starts.length - 1;
    if (index > 0 && group === groups.at(index - 1) && last >= 0) {
      spans.lengths[last] = end - (spans.starts.at(last) ?? 0);
    } else {
      spans.starts.push(start);
      spans.lengths.push(end - start);
    }
  });
  return spans;
}
