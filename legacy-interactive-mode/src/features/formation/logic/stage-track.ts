/**
 * The stage board's composition (board v2): one station in hand, its
 * object the centrepiece in a hero place off the page's middle — each
 * faculty on its own side, so no two stages compose alike — the passed
 * station rising away under the masthead, the next waiting below, smaller
 * and partly in view. Positions are shares of the board's width, so nothing
 * is ever stretched.
 */

/** The centrepiece's width, of the board's. */
export const STAGE_HERO = 0.42;
/** How far apart stations are down the track, of the board's width: close enough that the next shows. */
const GAP = 0.6;
/** How small a neighbour gets, of the centrepiece: still a sculpture, plainly not the one in hand. */
const NEIGHBOUR_SCALE = 0.48;
/** How much of its light a neighbour keeps. */
const NEIGHBOUR_LIGHT = 0.45;
/** Where the hero place sits down the stage, of its height: above the middle, the words and the next beneath. */
const HERO_DOWN = 0.36;
/**
 * Each faculty's hero place across the board (see, hear, understand, do,
 * speak, examine): to the right and the left in turn, never the middle,
 * each a little off the last.
 */
const HERO_ACROSS: readonly number[] = [0.68, 0.33, 0.66, 0.35, 0.69, 0.36];
/** A day's own station, which carries no object: where the track passes through it. */
const DAY_ACROSS = 0.5;

/** The stage under the masthead, on the board: its top and height (points). */
export type StageArea = { top: number; height: number };

/** A station's place at progress `shown`. */
export type StagePlace = {
  /** Its centre on the board (points). */
  x: number;
  y: number;
  /** Its size, of the centrepiece's. */
  scale: number;
  /** How strong its light and shadow are: the one in hand most. */
  prominence: number;
  /** How present it is: fading as it rises under the masthead. */
  presence: number;
  /** How far it is from the one in hand, in stations (less is passed). */
  off: number;
};

/** Where a station sits across the board: its faculty's side, or the middle for a day's own. */
function acrossOf(object: number): number {
  "worklet";
  return object < 0 ? DAY_ACROSS : (HERO_ACROSS[object] ?? DAY_ACROSS);
}

// Before its users: a worklet is a constant once compiled, so it isn't hoisted.
/** Where a station's centre sits down the board, `off` stations from the one in hand (points). */
export function stageYAt(off: number, width: number, area: StageArea): number {
  "worklet";
  return area.top + area.height * HERO_DOWN + off * GAP * width;
}

/**
 * Every station's place at progress `shown`, on a board `width` points
 * wide, its stage `area` under the masthead. `objects` is the stations top
 * to bottom, each its `IDEAL_OBJECTS` index, or -1 for a day's own.
 */
export function stagePlacesAt(
  shown: number,
  width: number,
  area: StageArea,
  objects: readonly number[],
): StagePlace[] {
  "worklet";
  return objects.map((object, i) => {
    const off = i - shown;
    const near = Math.min(1, Math.abs(off));
    const scale = 1 - (1 - NEIGHBOUR_SCALE) * near;
    const y = stageYAt(off, width, area);
    const r = (STAGE_HERO * width * scale) / 2;
    // Rising under the masthead: whole until its top reaches the stage's top, gone as its centre passes it.
    const presence = Math.min(1, Math.max(0, (y + r - area.top) / Math.max(1, 2 * r)));
    return {
      x: acrossOf(object) * width,
      y,
      scale,
      prominence: 1 - (1 - NEIGHBOUR_LIGHT) * near,
      presence,
      off,
    };
  });
}

/** Where the pencil line runs: through every station's place with the first in hand (`stageLineShift` slides it to where the board is). */
export function stageLinePoints(
  width: number,
  area: StageArea,
  objects: readonly number[],
): { x: number; y: number }[] {
  return objects.map((object, i) => ({ x: acrossOf(object) * width, y: stageYAt(i, width, area) }));
}

/** How far the pencil line slides at progress `shown` (points). */
export function stageLineShift(shown: number, width: number): number {
  "worklet";
  return -shown * GAP * width;
}

/** Which side a station's words take: opposite its object. */
export function wordsSideOf(x: number, width: number): "left" | "right" {
  return x > width / 2 ? "left" : "right";
}

/** Where a station's object sits across the board (points), for its words to take the other side. */
export function stageAcross(object: number, width: number): number {
  return acrossOf(object) * width;
}

/** Which side a faculty's sculpture takes on the stage: so its sheet can set it the same way. */
export function stageSideOf(object: number): "left" | "right" {
  return acrossOf(object) > 0.5 ? "right" : "left";
}
