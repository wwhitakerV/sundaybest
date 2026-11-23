import { clampUnit } from "@/utils/motion/clampUnit";
import { easeInOut } from "@/utils/motion/easeInOut";

/**
 * How Home's featured study answers the scroll: its artwork held back a
 * little (parallax) and stretching when pulled down past the top; the words
 * and Continue under it collapsing up into the plan bar with the gesture,
 * fading; the masthead fading as the artwork reaches it; and the bar coming
 * in, white, as the artwork leaves — the artwork flying up into its
 * thumbnail. All worked out from how far the page has scrolled, so it tracks
 * the finger and reverses on the way back. Worklets: they run on the UI
 * thread, with the scroll.
 *
 * A worklet here calls only worklets defined above it. A worklet's closure
 * is captured in file order, so one calling another defined further down
 * finds nothing on the UI thread — and an error there aborts the app.
 */

/** Where things sit with the page at rest, in window points — measured once laid out. */
export type StudyScrollGeometry = {
  artworkLeft: number;
  artworkTop: number;
  artworkWidth: number;
  artworkHeight: number;
  /** The top of the study's head: its double rule. */
  headTop: number;
  /** The top of the words under the artwork, and of Continue under them. */
  wordsTop: number;
  continueTop: number;
  /** The foot of the masthead's wordmark — its paint: gone as the double rule touches it. */
  mastheadBottom: number;
  /** The plan bar's foot: the status bar and its row. */
  barBottom: number;
};

export type Rect = { x: number; y: number; width: number; height: number };

/** How much of the scroll the artwork holds back as it goes: a layer under the words, not flat on the page. */
export const PARALLAX = 0.15;
/**
 * The content under the artwork fading as it nears the bar: over its last
 * this-many points before it, moving with the page — never faster — so it
 * dissolves up into the bar.
 */
const COLLAPSE_RANGE = 180;
/** How readily the artwork gives when pulled down past the top: iOS's own rubber band. */
const RUBBER_BAND = 0.55;

/** Whether the page's been measured: until then nothing moves. */
function isMeasured(geometry: StudyScrollGeometry): boolean {
  "worklet";
  return geometry.artworkHeight > 0;
}

/** The artwork's offset as it scrolls: held back by `parallax` of the distance. */
export function getArtworkLift(scrolled: number, parallax: number): number {
  "worklet";
  return scrolled > 0 ? scrolled * parallax : 0;
}

/**
 * How much the artwork grows when the page is pulled down past its top:
 * from its foot, up into the room, giving way as iOS's rubber band does —
 * less for each point more it's pulled — and never wider than the screen,
 * its edges reaching the screen's at most.
 */
export function getArtworkStretch(scrolled: number, geometry: StudyScrollGeometry): number {
  "worklet";
  if (scrolled >= 0 || !isMeasured(geometry)) return 1;
  const edgeScale = (geometry.artworkWidth + geometry.artworkLeft * 2) / geometry.artworkWidth;
  // How tall it is when it's grown to the screen's edges: as far as it can grow.
  const most = geometry.artworkHeight * (edgeScale - 1);
  if (most <= 0) return 1;
  const growth = most * (1 - 1 / ((-scrolled * RUBBER_BAND) / most + 1));
  return 1 + growth / geometry.artworkHeight;
}

/**
 * The scroll over which the bar comes in: the artwork's whole climb, from
 * the page's first movement until its foot passes under where the bar sits —
 * as long as it can be, so the flight is never hurried.
 */
export function getBarRange(geometry: StudyScrollGeometry, parallax: number) {
  "worklet";
  const bottom = geometry.artworkTop + geometry.artworkHeight;
  return { start: 0, end: Math.max(0, (bottom - geometry.barBottom) / (1 - parallax)) };
}

/** How far in the bar has come, 0 to 1 — the masthead giving way as it does. */
export function getBarProgress(
  scrolled: number,
  geometry: StudyScrollGeometry,
  parallax: number,
): number {
  "worklet";
  if (!isMeasured(geometry)) return 0;
  const { start, end } = getBarRange(geometry, parallax);
  return end > start ? clampUnit((scrolled - start) / (end - start)) : scrolled >= end ? 1 : 0;
}

/**
 * How much of a part of the study under the artwork (whose top is `top` at
 * rest) still shows as it nears the bar, 1 to 0: it moves with the page and
 * fades out over its last `COLLAPSE_RANGE` points.
 */
export function getCollapse(scrolled: number, top: number, geometry: StudyScrollGeometry): number {
  "worklet";
  if (!isMeasured(geometry) || top === 0) return 1;
  return clampUnit((top - scrolled - geometry.barBottom) / COLLAPSE_RANGE);
}

/** How far the artwork may grow, pulled down, before the head over it has gone. */
const HEAD_STRETCH_FADE = 0.06;

/**
 * The study's head — its double rule and labels — as the page moves:
 * dissolving with its words as they near the bar, and giving way as the
 * artwork grows up into it, pulled down. Calls `getCollapse`, so it's defined after it.
 */
export function getHeadOpacity(
  scrolled: number,
  geometry: StudyScrollGeometry,
  stretch: number,
): number {
  "worklet";
  const pulled = clampUnit(1 - (stretch - 1) / HEAD_STRETCH_FADE);
  return Math.min(getCollapse(scrolled, geometry.wordsTop, geometry), pulled);
}

/** Where the artwork is on the screen as the page scrolls, held back by the parallax. */
export function getArtworkRect(
  scrolled: number,
  geometry: StudyScrollGeometry,
  parallax: number,
): Rect {
  "worklet";
  return {
    x: geometry.artworkLeft,
    y: geometry.artworkTop - scrolled + getArtworkLift(scrolled, parallax),
    width: geometry.artworkWidth,
    height: geometry.artworkHeight,
  };
}

/**
 * The masthead as the study's double rule comes up to it: whole with the
 * page at rest, fading as the rule rises, gone the moment the rule touches
 * the wordmark's paint. The rule moves with the page.
 */
export function getMastheadOpacity(scrolled: number, geometry: StudyScrollGeometry): number {
  "worklet";
  if (!isMeasured(geometry) || geometry.headTop === 0) return 1;
  const room = geometry.headTop - geometry.mastheadBottom;
  if (room <= 0) return scrolled > 0 ? 0 : 1;
  return clampUnit((room - scrolled) / room);
}

/**
 * The plan bar's words and button: coming in only once the study's double
 * rule has reached the top of the screen, and whole as the bar is (the end
 * of its range). Calls `getBarRange`, so it's defined after it.
 */
export function getBarWordsOpacity(
  scrolled: number,
  geometry: StudyScrollGeometry,
  parallax: number,
): number {
  "worklet";
  if (!isMeasured(geometry) || geometry.headTop === 0) return 0;
  const start = geometry.headTop;
  const { end } = getBarRange(geometry, parallax);
  if (end <= start) return scrolled >= start ? 1 : 0;
  return clampUnit((scrolled - start) / (end - start));
}

/**
 * The artwork in flight, `progress` of the way from where it is into the
 * bar's thumbnail — eased, so it sets off gently and settles gently.
 */
export function getFlightRect(progress: number, from: Rect, to: Rect): Rect {
  "worklet";
  const eased = easeInOut(progress);
  const mix = (a: number, b: number) => a + (b - a) * eased;
  return {
    x: mix(from.x, to.x),
    y: mix(from.y, to.y),
    width: mix(from.width, to.width),
    height: mix(from.height, to.height),
  };
}
