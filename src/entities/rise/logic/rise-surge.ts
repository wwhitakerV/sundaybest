import type { RiseGame } from "./rise-rules";
import { activePair } from "./rise-step";

/**
 * The surge: in each pair's last moments before the line, a buzz that builds
 * from light to strong, its taps coming faster as it grows — and stops dead
 * at the line, where the pop or burst lands. The line's tension, felt: it
 * plays whether or not a mark is down.
 */
export const SURGE = {
  /** How long before the line it starts. */
  windowMs: 1500,
  /** The gap between its first taps, and the least gap it closes to. */
  firstGapMs: 140,
  lastGapMs: 60,
  /** Its first tap's strength (0–1); the last is all but full. */
  firstLevel: 0.15,
};

export type SurgeTick = { at: number; level: number };

/**
 * A pair's surge taps, for a rise of `riseMs`: when each lands, in ms into
 * the rise, and how hard — closer together and stronger as the line nears.
 */
export function surgeTicks(riseMs: number): SurgeTick[] {
  "worklet";
  const from = riseMs - SURGE.windowMs;
  const ticks: SurgeTick[] = [];
  let at = from;
  while (at < riseMs) {
    const share = (at - from) / SURGE.windowMs;
    ticks.push({ at, level: SURGE.firstLevel + (1 - SURGE.firstLevel) * share });
    at += Math.round(SURGE.firstGapMs + (SURGE.lastGapMs - SURGE.firstGapMs) * share);
  }
  return ticks;
}

/**
 * Where the surge is now: the pair rising and the last of its taps passed,
 * with that tap's strength — or null before its window, between pairs, at
 * the line, and before the game's begun.
 */
export function surgeStep(game: RiseGame): { pair: number; tick: number; level: number } | null {
  "worklet";
  if (game.phase === "ready") return null;
  const pair = activePair(game);
  if (pair < 0) return null;
  const { start, riseMs } = game.pairs[pair]!;
  const ticks = surgeTicks(riseMs);
  const at = game.time - start;
  let tick = -1;
  for (let index = 0; index < ticks.length && ticks[index]!.at <= at; index += 1) tick = index;
  return tick < 0 ? null : { pair, tick, level: ticks[tick]!.level };
}
