import { motion } from "@/theme";
import { RIBBON_WINDOW } from "@/ui/ribbon/ribbon";
import type { FilmLine, FilmScene } from "./film";

const { film } = motion;

/** How long a line takes to type: each letter's slot, and its last letter landing. */
function typingMs(line: FilmLine): number {
  if (line.text.length === 0) return 0;
  const letter = line.slow ? film.wordsLetterMs : film.letterMs;
  return (line.text.length + RIBBON_WINDOW) * letter;
}

/**
 * When each of a scene's lines starts typing, from the scene's start: once
 * its wash is under way — or, carrying on a day on its colour, once the
 * line before has faded — then a beat after the one before.
 */
export function lineStarts(scene: FilmScene): number[] {
  const starts: number[] = [];
  let at = scene.continues === true ? film.beatFadeMs : film.wordsAfterWashMs;
  for (const line of scene.lines) {
    starts.push(at);
    at += typingMs(line) + film.lineGapMs;
  }
  return starts;
}

/** When a scene's words are all typed, from its start. */
export function typedAt(scene: FilmScene): number {
  const starts = lineStarts(scene);
  const last = scene.lines.at(-1);
  return last ? (starts.at(-1) ?? 0) + typingMs(last) : film.wordsAfterWashMs;
}

/** When a scene's all there, from its start: the opening's name typed and its bars in, a told scene's words written, the end card in. */
function writtenAt(scene: FilmScene): number {
  if (scene.kind === "opening") {
    // The plan's name types in once the flood's in.
    const named = film.flood.ms + ((scene.caption ?? "").length + RIBBON_WINDOW) * film.letterMs;
    return Math.max(film.enterMs, named);
  }
  // Long enough for the white to reach the corners and the card to come fully in.
  if (scene.kind === "end") return film.washMs + film.endMs;
  return typedAt(scene);
}

/** How long a scene lasts: held `holdMs` once it's all written; the end card until it's in. */
function sceneLength(scene: FilmScene): number {
  if (scene.kind === "end") return writtenAt(scene);
  return writtenAt(scene) + film.holdMs;
}

/**
 * The film laid end to end: when each scene starts, how long each lasts,
 * and when each is all written (from its start).
 */
export function filmTimeline(scenes: readonly FilmScene[]): {
  starts: number[];
  lengths: number[];
  written: number[];
} {
  const lengths = scenes.map(sceneLength);
  const written = scenes.map(writtenAt);
  const starts: number[] = [];
  lengths.reduce((at, length) => {
    starts.push(at);
    return at + length;
  }, 0);
  return { starts, lengths, written };
}

/**
 * How much of the film's one planet shows, `time` into it (0–1): there from
 * the start, as the film zooms in onto it; fading as the
 * story's first colour washes over it; back for the end card. With nothing
 * between the opening and the end card, it simply stays. Worklet.
 */
export function planetShown(
  time: number,
  starts: readonly number[],
  lengths: readonly number[],
): number {
  "worklet";
  const clamp = (value: number) => Math.min(1, Math.max(0, value));
  if (starts.length <= 2) return 1;
  const storyAt = starts.at(1) ?? 0;
  const endAt = starts.at(-1) ?? 0;
  if (time < storyAt + film.washMs) {
    return 1 - clamp((time - storyAt) / (film.washMs / 2));
  }
  const back = clamp((time - endAt - film.washMs / 2) / film.endMs);
  return lengths.length > 0 ? back : 0;
}

/**
 * The most a frame moves the film on: a slow frame keeps real time, so
 * nothing slows into slow motion; only a long gap (the app away) is cut
 * short, so the film never leaps whole scenes.
 */
const LONGEST_FRAME_MS = 100;

/**
 * The film's clock a frame on, `delta` ms later — in real time, a long gap
 * cut short (`LONGEST_FRAME_MS`) — never past the end card (`endAt`).
 * Held by a finger
 * (`heldAt`, where the scene on screen is all written), it keeps writing to
 * there and goes no further: never on to the next scene. Worklet.
 */
export function nextFilmTime(
  time: number,
  delta: number,
  limits: { endAt: number; heldAt?: number | null },
): number {
  "worklet";
  const { endAt, heldAt = null } = limits;
  // Held in its countdown, it stays where it is.
  const held = heldAt === null ? endAt : Math.min(endAt, Math.max(time, heldAt));
  return Math.min(held, time + Math.min(delta, LONGEST_FRAME_MS));
}

/** The scene whose time it is, `time` into the film — the last once it's reached. Worklet. */
export function sceneAt(time: number, starts: readonly number[]): number {
  "worklet";
  let index = 0;
  for (let at = 0; at < starts.length; at += 1) {
    if ((starts.at(at) ?? 0) <= time) index = at;
  }
  return index;
}

/** Where the scene on screen, `time` into the film, is all written, on the film's clock. Worklet. */
export function heldAt(
  time: number,
  starts: readonly number[],
  written: readonly number[],
): number {
  "worklet";
  const scene = sceneAt(time, starts);
  return (starts.at(scene) ?? 0) + (written.at(scene) ?? 0);
}
