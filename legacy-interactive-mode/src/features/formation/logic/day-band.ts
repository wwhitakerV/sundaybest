import { smooth } from "./formation-track";

/**
 * The journey's page (board v3): the steps of a day one even stretch apart,
 * and between two days a white band that's part of the same scroll. It
 * comes in `BAND_COMPACT` tall and grows to fill the screen, holds through a
 * stretch of scroll with a place to rest in its middle, and collapses the
 * same way going out — the old day riding its top edge away,
 * the new day riding in on its bottom edge. Everything is a function of the
 * position alone, so it runs backwards exactly under a finger. Positions are
 * in steps: one is the finger's travel between two faculties of a day.
 */

/*
 * Tune the band here. Scroll amounts are shares of the screen's height: larger
 * is slower under the finger, and around 1 or more the band's edge moves no
 * faster than the finger does.
 */
/** How tall the band is as it comes in and goes out (points). */
const BAND_COMPACT = 120;
/** How much scroll it takes to expand and fill the screen. */
const BAND_EXPAND_SCROLL = 1;
/** How much scroll it holds the screen through, half either side of its resting place. */
const BAND_HOLD_SCROLL = 0.4;
/** How much scroll it takes to collapse and go. */
const BAND_COLLAPSE_SCROLL = 1;
/**
 * How fast it moves on its own after a flick or a let-go, through a band or on
 * the way to one: lower is slower. 5 takes about 3 seconds; 20 about half that.
 */
export const BAND_SETTLE_STIFFNESS = 18;

/** How much scroll a whole band takes, and where in it the resting place is. */
const BAND_TRAVEL = BAND_EXPAND_SCROLL + BAND_HOLD_SCROLL + BAND_COLLAPSE_SCROLL;
const BAND_REST = BAND_EXPAND_SCROLL + BAND_HOLD_SCROLL / 2;

type Band = {
  /** The day's own station. */
  station: number;
  /** Where it starts and ends, as positions: the steps either side. */
  start: number;
  end: number;
  /** How far through it starts (points): Day 1's, with nothing above it, starts at rest. */
  from: number;
};

export type JourneyLayout = {
  screen: number;
  /** A step's travel (points). */
  step: number;
  objects: readonly number[];
  /** Each station's position: a day's own is its band's resting place. */
  positions: readonly number[];
  /** The positions it can come to rest on, in order: its faculties, and each band's middle. */
  stops: readonly number[];
  /** Whether each stop is a band's: a throw lands on one, never carrying past it. */
  stopIsBand: readonly boolean[];
  /** Whether each stop is a faculty still to do: nothing scrolls past it, only into it. */
  stopIsGate: readonly boolean[];
  bands: readonly Band[];
  last: number;
};

/** A band on the screen: its edges (points from the screen's top). */
export type BandNow = { station: number; top: number; bottom: number };

export type JourneyNow = {
  /** The station in hand (between two as it moves through a day). */
  shown: number;
  /** How far the page rides on the band's edge (points). */
  push: number;
  band: BandNow | null;
};

/** The page laid out for `objects`, top to bottom, each its `IDEAL_OBJECTS` index or -1 for a day's own. */
export function journeyLayoutOf(
  objects: readonly number[],
  screen: number,
  step: number,
  toDo: readonly boolean[],
): JourneyLayout {
  const travel = screen * BAND_TRAVEL;
  const resting = screen * BAND_REST;
  const positions: number[] = [];
  const stops: number[] = [];
  const stopIsBand: boolean[] = [];
  const stopIsGate: boolean[] = [];
  const bands: Band[] = [];
  let at = 0;
  objects.forEach((object, i) => {
    if (object < 0) {
      const from = i === 0 ? resting : 0;
      const rest = at + (resting - from) / step;
      positions.push(rest);
      stops.push(rest);
      stopIsBand.push(true);
      stopIsGate.push(false);
      bands.push({ station: i, start: at, end: at + (travel - from) / step, from });
      at += (travel - from) / step;
      return;
    }
    positions.push(at);
    stops.push(at);
    stopIsBand.push(false);
    stopIsGate.push(toDo[i] ?? false);
    if ((objects[i + 1] ?? -1) >= 0) at += 1;
  });
  return { screen, step, objects, positions, stops, stopIsBand, stopIsGate, bands, last: at };
}

// Worklets are constants once compiled, never hoisted: each stands above its users.
/** The band coming in, `s` points in: its leading edge first at the finger's pace, then easing into the fill. */
function comingIn(s: number, reach: number, screen: number): { lead: number; tail: number } {
  "worklet";
  const e = smooth(s / reach);
  return { lead: screen - s - (screen - reach) * e, tail: screen + BAND_COMPACT * (1 - e) };
}

/** The band's edges, `s` points through it: coming in, holding, and going out as coming in mirrored. */
function bandEdgesAt(s: number, screen: number): { top: number; bottom: number } {
  "worklet";
  const expand = screen * BAND_EXPAND_SCROLL;
  const collapse = screen * BAND_COLLAPSE_SCROLL;
  const travel = screen * BAND_TRAVEL;
  if (s <= expand) {
    const { lead, tail } = comingIn(s, expand, screen);
    return { top: lead, bottom: tail };
  }
  if (s >= travel - collapse) {
    const { lead, tail } = comingIn(travel - s, collapse, screen);
    return { top: screen - tail, bottom: screen - lead };
  }
  return { top: 0, bottom: screen };
}

/** How much of the band is on the screen (points). */
function bandShowing(band: BandNow, screen: number): number {
  "worklet";
  return Math.max(0, Math.min(band.bottom, screen) - Math.max(band.top, 0));
}

/** How far the band has filled the screen, 0 at its compact height, 1 at the screen's. */
export function bandFill(band: BandNow, screen: number): number {
  "worklet";
  return Math.min(
    1,
    Math.max(0, (bandShowing(band, screen) - BAND_COMPACT) / (screen - BAND_COMPACT)),
  );
}

/** Where its words centre: the middle of what's showing, or of its compact height while it's still crossing the edge. */
export function bandMiddle(band: BandNow, screen: number): number {
  "worklet";
  if (bandShowing(band, screen) >= BAND_COMPACT) {
    return (Math.max(band.top, 0) + Math.min(band.bottom, screen)) / 2;
  }
  return band.top > 0 ? band.top + BAND_COMPACT / 2 : band.bottom - BAND_COMPACT / 2;
}

/** What's on the screen at `position`. The page changes day while the band covers it. */
export function journeyAt(position: number, layout: JourneyLayout): JourneyNow {
  "worklet";
  const p = Math.max(0, position);
  const { screen, bands, positions, objects } = layout;
  for (let b = 0; b < bands.length; b += 1) {
    const band = bands[b]!;
    if (p >= band.start && p <= band.end) {
      const s = band.from + (p - band.start) * layout.step;
      const { top, bottom } = bandEdgesAt(s, screen);
      const middle = screen * BAND_REST;
      const leaving = s < middle;
      return {
        shown: band.station + (leaving ? -1 : 1),
        push: leaving ? top - screen : bottom,
        band: { station: band.station, top, bottom },
      };
    }
  }
  let i = positions.length - 1;
  while (i > 0 && (positions[i]! > p || objects[i]! < 0)) i -= 1;
  return { shown: i + (p - positions[i]!), push: 0, band: null };
}
