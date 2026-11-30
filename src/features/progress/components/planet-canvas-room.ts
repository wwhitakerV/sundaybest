import { PLATE_REACH, openedScale } from "../logic/plate-layout";
import { RING_REACH, RING_ROOM } from "./draw-edge-light";
import { PLANET_SHADOW } from "./draw-planet";
import { RAY_REACH } from "./planet-rays";

/** Room round the planet for its shadow, which falls past its edge. */
const ROOM = PLANET_SHADOW.dx + PLANET_SHADOW.blur * 2;

/**
 * Room round a planet `size` across: for its shadow, the light leaking past
 * its edge, its ring blown off as it bursts — and its pieces, spread wider
 * across (`spread`), never cut off at the canvas's sides.
 */
export function roomFor(size: number, spread: number): number {
  const reach = (size / 2) * Math.max(RAY_REACH, RING_REACH);
  const wider = (size / 2) * openedScale(1) * PLATE_REACH * (spread - 1);
  return Math.max(ROOM, Math.ceil(reach + RING_ROOM + wider));
}
