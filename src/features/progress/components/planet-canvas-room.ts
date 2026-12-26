import { motion } from "@/theme";
import { PLATE_REACH, openedScale } from "../logic/plate-layout";
import { RING_REACH, RING_ROOM } from "./draw-edge-light";
import { PLANET_SHADOW } from "./draw-planet";
import { MIST_REACH } from "./mist";
import { RAY_REACH } from "./planet-rays";

/** Room round the planet for its shadow, which falls past its edge. */
const ROOM = PLANET_SHADOW.dx + PLANET_SHADOW.blur * 2;

/**
 * Room round a planet `size` across: for its shadow, the light leaking past
 * its edge, its ring blown off as it bursts — and its pieces, spread wider
 * across (`spread`), never cut off at the canvas's sides; and, for a planet
 * whose mist may come alive (`smoky`, Progress's), its mist loosened and
 * drifting like smoke.
 */
export function roomFor(size: number, spread: number, smoky = false): number {
  const reach = (size / 2) * Math.max(RAY_REACH, RING_REACH);
  const wider = (size / 2) * openedScale(1) * PLATE_REACH * (spread - 1);
  const room = Math.max(ROOM, Math.ceil(reach + RING_ROOM + wider));
  return smoky ? Math.max(room, Math.ceil(smokeEdge(size) - size / 2)) : room;
}

/** How far from a planet's middle its mist reaches at its most loosened and drifted: its thin edge, 1.3 of its reach, spread, and carried. */
function smokeEdge(size: number): number {
  const { loosen, drift } = motion.film.mist;
  return (size / 2) * openedScale(1) * MIST_REACH * (1.3 * (1 + loosen) + drift * 0.3);
}
