import { smooth } from "./formation-track";

/**
 * Scrolling into a faculty (the journey): one line, `inside`, from the board
 * (0) through the zoom to the first block (`ZOOM_SCROLL`), then a stop to each
 * block after. In steps, as the page is: one is the finger's travel between
 * two faculties. Everything here is a function of that line alone, so it runs
 * backwards exactly under a finger.
 */

/*
 * Tune the zoom and the blocks here.
 */
/** How much scroll the zoom takes: larger is slower under the finger. */
export const ZOOM_SCROLL = 1.8;
/** How much scroll each block takes to the next. */
const BLOCK_SCROLL = 1;
/** How large the page gets, zoomed all the way (of its size): evenly, and never past where the art stays sharp. */
const ZOOM_SCALE = 2;
/** Where in the zoom the focused sculpture fades, from and to: gone before the page reaches its full scale. */
const SCULPTURE_FADE = { from: 0.25, to: 0.85 };
/** Where in the zoom everything else has gone by. */
const OTHERS_GONE = 0.45;
/** Where in the zoom the faculty's page starts to come in. */
const PAGE_FROM = 0.7;
/** How firmly it moves by itself, in the zoom and between blocks: lower is slower. */
export const INSIDE_STIFFNESS = 28;
/** How far a page drifts as it leaves and another comes (points), and how soon it's gone: half way. */
const PAGE_DRIFT = { travel: 90, goneAt: 0.5 };

const ON_BLOCK = 0.001;

/** How far zoomed `inside` is, 0–1. */
export function zoomAt(inside: number): number {
  "worklet";
  return Math.min(1, Math.max(0, inside / ZOOM_SCROLL));
}

/** How large the page is at zoom `z`. */
export function zoomScale(z: number): number {
  "worklet";
  return 1 + (ZOOM_SCALE - 1) * smooth(z);
}

/** How strong the focused sculpture is at zoom `z`. */
export function zoomSculptureFade(z: number): number {
  "worklet";
  return 1 - smooth((z - SCULPTURE_FADE.from) / (SCULPTURE_FADE.to - SCULPTURE_FADE.from));
}

/** How strong everything else on the page is at zoom `z`. */
export function zoomOthersFade(z: number): number {
  "worklet";
  return 1 - smooth(z / OTHERS_GONE);
}

/** How strong the faculty's own page is at zoom `z`. */
export function zoomPageIn(z: number): number {
  "worklet";
  return smooth((z - PAGE_FROM) / (1 - PAGE_FROM));
}

/** Where `inside` ends for a faculty of `blocks` blocks: its last. */
export function insideEnd(blocks: number): number {
  "worklet";
  return ZOOM_SCROLL + Math.max(0, blocks - 1) * BLOCK_SCROLL;
}

/** Which block `inside` is at (between two as it moves; below 0 in the zoom). */
export function blockAt(inside: number): number {
  "worklet";
  return (inside - ZOOM_SCROLL) / BLOCK_SCROLL;
}

/**
 * Where a let-go `inside` comes to rest, thrown `projected` on (`moved`, with
 * enough speed to mean it): one block at a time, or to the nearest stop. Past
 * the last block there's nowhere to go: only Done leads out.
 */
export function insideSettle(from: number, projected: number, moved: boolean, blocks: number): number {
  "worklet";
  const end = insideEnd(blocks);
  if (!moved) {
    if (from < ZOOM_SCROLL) return from < ZOOM_SCROLL / 2 ? 0 : ZOOM_SCROLL;
    return Math.min(end, ZOOM_SCROLL + Math.round(blockAt(from)) * BLOCK_SCROLL);
  }
  if (projected > 0) {
    if (from < ZOOM_SCROLL) return ZOOM_SCROLL;
    return Math.min(end, ZOOM_SCROLL + (Math.floor(blockAt(from) + ON_BLOCK) + 1) * BLOCK_SCROLL);
  }
  if (from <= ZOOM_SCROLL + ON_BLOCK) return 0;
  return ZOOM_SCROLL + (Math.ceil(blockAt(from) - ON_BLOCK) - 1) * BLOCK_SCROLL;
}

/** How far page `k` has drifted from its place at page position `at` (points). */
export function pageDriftAt(k: number, at: number): number {
  "worklet";
  return (k - at) * PAGE_DRIFT.travel;
}

/** How strong page `k` is at page position `at`: whole in hand, and gone half way to the next. */
export function pageStrengthAt(k: number, at: number): number {
  "worklet";
  return Math.max(0, 1 - Math.abs(k - at) / PAGE_DRIFT.goneAt);
}
