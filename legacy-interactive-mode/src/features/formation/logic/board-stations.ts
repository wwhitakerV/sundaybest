/**
 * A plan's board, as the track carries it: every day's stations, top to
 * bottom — the day's own (its number and title, no object), then its six
 * faculties, each riding as its object (`IDEAL_OBJECTS`, in their order).
 */

/** A day's stations: its own, then its six faculties. */
export const STATIONS_PER_DAY = 7;

/** One block of a faculty's text: its parts, each a paragraph, all at one size. */
export type FacultyBlock = readonly string[];

/** One station of the board: what rides it and what its words say. */
export type BoardStation = {
  /** Stable across renders: the day's, or the day's and its faculty's. */
  key: string;
  /** The `IDEAL_OBJECTS` index of the object it carries; -1 for a day's own station, which carries none. */
  object: number;
  /** In tracked capitals over its title: `DAY 3`, or the faculty's name (`SEE`). */
  label: string;
  /** The day's title, or the faculty's question. */
  title: string;
  /** A line under it, if any: when a locked day opens. */
  body: string | null;
  /** Its day isn't open yet: the object muted, a lock by the label. */
  locked: boolean;
  /** The day it belongs to, as the stage board's masthead heads it. */
  dayNumber: number;
  /** `DAY 02 / 07`, in tracked capitals. */
  dayLabel: string;
  dayTitle: string;
  /** What the day sets out to do, in a line; none for plans made before it. */
  focus: string | null;
  /** A faculty's stage (`01 — SEE`) and its place in its day (`1 of 6`); none for a day's own. */
  stage: string | null;
  count: string | null;
  /** The way on from it (`NEXT — HEAR`, `NEXT — DAY 2`); none at the plan's end. */
  next: string | null;
  /** A faculty read through to Done. */
  finished: boolean;
  /** Its day and faculty, as the journey's head says them (`Day 01 · See`). */
  heroLabel: string;
  /** Where a faculty sits in its day (`Step 1 of 6`). */
  step: string | null;
  /** The way into it, as the journey's footer says it: none for a locked day. */
  action: "Start" | "Continue" | "Open again" | null;
  /** When its day opens, while it's locked. */
  opens: string | null;
  /** Its whole day is done. */
  dayDone: boolean;
  /** A faculty's text, block by block, as it's read scrolled into; none for a day's own. */
  blocks: readonly FacultyBlock[];
  /** A day's own station, once a plan's under way: the faculty in hand, and all of the day's with where each stands. */
  facultyNow: {
    name: string;
    steps: readonly { name: string; state: "done" | "now" | "ahead" }[];
  } | null;
};
