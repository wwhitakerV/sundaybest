import { pencilStrokesOf, type PencilStroke } from "./formation-pencil";

type Point = { x: number; y: number };

/**
 * The day's faculties on a flowing horizontal line, in points: one even gap
 * apart, the one in hand in the screen's middle, the rest running off either
 * side — never all on the screen at once — and the line running off with them.
 */

/** How far apart the stops are, of the screen's width: three whole on the screen and the next two cut by its edges. */
const GAP = 0.29;
/** The line's flow: how far it rises and falls (points), and how long a wave is, in gaps — not a whole number, so no two stops sit alike. */
const FLOW = { rise: 6, waveGaps: 2.3, phase: 0.7 };
/** How far apart the line is laid (points): close enough to bend smoothly. */
const LAID_EVERY = 8;

export type DayTrackLayout = {
  /** Half the room a name has either side of its stop (points). */
  nameRoom: number;
  /** Each faculty's stop. */
  stops: Point[];
  /** The line, across the whole screen. */
  line: Point[];
};

/** The line's height at `x`, from the first stop: one even wave. */
function flowAt(x: number, gap: number): number {
  return FLOW.rise * Math.sin((2 * Math.PI * x) / (gap * FLOW.waveGaps) + FLOW.phase);
}

/** Points along the line from `from` to `to` (points from the first stop). */
function laid(from: number, to: number, gap: number, shift: number, middle: number): Point[] {
  const points: Point[] = [];
  for (let x = from; x < to; x += LAID_EVERY) points.push({ x: x + shift, y: middle + flowAt(x, gap) });
  points.push({ x: to + shift, y: middle + flowAt(to, gap) });
  return points;
}

/**
 * The track on a screen `width` points wide and `height` tall, for `count`
 * stops with the `at`th in hand. The line runs on past the first and last
 * stops and off the screen, either way.
 */
export function dayTrackOf(count: number, at: number, width: number, height: number): DayTrackLayout {
  const gap = width * GAP;
  const middle = height / 2;
  const shift = width / 2 - at * gap;
  return {
    nameRoom: gap,
    stops: Array.from({ length: count }, (_, i) => {
      const x = i * gap;
      return { x: x + shift, y: middle + flowAt(x, gap) };
    }),
    line: laid(-shift, width - shift, gap, shift, middle),
  };
}

/**
 * The drawing round the stop in hand, in points from it, so it carries the
 * weight of the track, as the board's objects do: short strands off the line,
 * set unevenly so neither side mirrors the other; line art; small rings. All
 * within the track's own height, clear of the names over it.
 */
const STRANDS: readonly (readonly Point[])[] = [
  [
    { x: 11, y: 9 },
    { x: 35, y: 16 },
    { x: 63, y: 12 },
    { x: 94, y: 18 },
  ],
  [
    { x: -13, y: -9 },
    { x: -38, y: -15 },
    { x: -67, y: -10 },
    { x: -96, y: -16 },
  ],
  [
    { x: 17, y: -11 },
    { x: 26, y: -14 },
    { x: 37, y: -13 },
  ],
  [
    { x: -19, y: 12 },
    { x: -29, y: 17 },
    { x: -43, y: 16 },
  ],
];
const ART = [
  { x: 41, y: 27, width: 46, seed: 11, lead: true },
  { x: -88, y: -24, width: 36, seed: 14, lead: false },
] as const;
const RINGS = [
  { x: 27, y: -20, r: 1.6 },
  { x: -54, y: 22, r: 2.2 },
  { x: 72, y: -8, r: 1.3 },
] as const;

export type DayTrackAccents = {
  strokes: PencilStroke[];
  art: { x: number; y: number; width: number; seed: number; lead: boolean }[];
  rings: { x: number; y: number; r: number }[];
};

/** The drawing round `stop`, on the screen. */
export function dayTrackAccentsAt(stop: Point): DayTrackAccents {
  const on = <T extends Point>(mark: T): T => ({ ...mark, x: mark.x + stop.x, y: mark.y + stop.y });
  return {
    strokes: STRANDS.flatMap((strand, i) => pencilStrokesOf(strand.map(on), i + 1)),
    art: ART.map(on),
    rings: RINGS.map(on),
  };
}
