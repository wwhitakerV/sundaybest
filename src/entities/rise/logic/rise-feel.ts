import { MODE, type RiseGame } from "./rise-rules";

/**
 * How RISE's payoffs feel: a saved pair's "+2.9s" springing up off it, and the
 * atmosphere deepening as balloons are saved into it. Worklets, for the board.
 */
export const FEEL = {
  /** The "+2.9s": how small it starts, and the share of its life it takes to pop to size. */
  gainFromScale: 0.7,
  gainPopShare: 0.13,
  /** How far a spring overshoots before it settles (the classic ease-out-back). */
  overshoot: 1.70158,
  /** The atmosphere's tint: how strong with nothing saved, and how much each saved one adds. */
  skyBase: 0.35,
  skyPerSave: (1 - 0.35) / 6,
};

/** Eases out past 1 and back: a spring that overshoots once, then settles. */
function easeOutBack(t: number): number {
  "worklet";
  const s = FEEL.overshoot;
  const u = t - 1;
  return 1 + (s + 1) * u ** 3 + s * u ** 2;
}

/**
 * A saved pair's "+2.9s", `life` (0–1) through its showing: how far it has
 * risen (a share of its rise, springing past 1 and back) and its size, popping
 * from small to past full and settling, early on.
 */
export function gainLift(life: number): { rise: number; scale: number } {
  "worklet";
  const t = Math.min(1, Math.max(0, life));
  const pop = Math.min(1, t / FEEL.gainPopShare);
  const scale = pop < 1 ? FEEL.gainFromScale + (1 - FEEL.gainFromScale) * easeOutBack(pop) : 1;
  return { rise: easeOutBack(t), scale };
}

/** The atmosphere's tint (0–1): faint at first, deepening with each balloon saved, whole with six. */
export function skyStrength(saved: number): number {
  "worklet";
  return Math.min(1, FEEL.skyBase + FEEL.skyPerSave * Math.max(0, saved));
}

/** How many balloons have been saved into the sky so far: what its darkness steps by. */
export function savedCount(game: RiseGame): number {
  "worklet";
  return game.balloons.filter((b) => b.mode === MODE.free).length;
}

/** The sky's strength on this board now: for the balloons saved into it so far. */
export function skyNow(game: RiseGame): number {
  "worklet";
  return skyStrength(savedCount(game));
}
