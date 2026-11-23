import { stepBalloons } from "../logic/rise-balloons";
import { burstBalloon, stepDamage } from "../logic/rise-damage";
import { touchesBalloon } from "../logic/rise-drift";
import { MODE, RISE, STRING_POINTS, type RiseGame } from "../logic/rise-rules";
import { inKeptClear, segmentLength } from "../logic/rise-setup";

/**
 * A page's living background: one balloon, adrift across the whole page as
 * the saved drift in the atmosphere — its answer on it, its string trailing,
 * glancing off the page's edges — or, for one that burst, drifting a moment
 * and bursting where it is, the game's paint landing behind the words. Built
 * from the game's own parts. Worklets, each after what it calls.
 */

/** The balloon's body, in points. */
const BALLOON_W = 104;
/**
 * How it comes in: somewhere along an edge (this share of it, from either
 * end, left out), turned up to `spread` (radians) either way off straight
 * in, at a speed between `slowest` and `fastest` (points/ms).
 */
const ENTRY = { inset: 0.15, spread: Math.PI / 3, slowest: 0.025, fastest: 0.045 };
/** Straight up, in radians from rightward (y runs down). */
const UP = -Math.PI / 2;

/** Where a page's balloon comes in: its edge, its place (shares of the page), its way (radians) and speed. */
export type DrifterEntry = {
  side: "bottom";
  x: number;
  y: number;
  heading: number;
  speed: number;
};

/**
 * A page's balloon's way in, drawn from `random` (0–1, three draws): from
 * the bottom — never the top or sides — anywhere along it, rising at a slant
 * and a pace of its own, so no two pages' balloons come in alike.
 */
export function drifterEntry(random: () => number): DrifterEntry {
  const along = ENTRY.inset + random() * (1 - ENTRY.inset * 2);
  const heading = UP + (random() - 0.5) * 2 * ENTRY.spread;
  const speed = ENTRY.slowest + random() * (ENTRY.fastest - ENTRY.slowest);
  return { side: "bottom", x: along, y: 1, heading, speed };
}
/** A burst one bursts this long into its page: long enough to be seen drifting. */
const BURST_AFTER_MS = 1700;
/** How far round its middle its blot reaches (a share of its width): kept clear of the words. */
const BURST_REACH = 0.5;
/** Its saved size, so at the nearest depth it's drawn at `BALLOON_W`. */
const NEAREST = 1.12;
/**
 * In a finger's hold: the squash as it's taken; let go slower than `still`
 * (points/ms), it stops dead for `restMs`; flung, never faster than
 * `fastest`; and how much an off-centre throw sets it spinning.
 */
const HAND = { squash: 0.0005, still: 0.06, restMs: 2000, fastest: 2.4, spin: 0.00005 };

/** The page's one-balloon game — the answer on it, and its time beneath when it kept one — the page's edges its own. */
export function drifterGame(
  width: number,
  height: number,
  label: string,
  note: string | null,
  entry: DrifterEntry,
): RiseGame {
  "worklet";
  const stage = {
    width,
    height,
    // Its floor exactly the page's foot, the hairline over the dots — debris rests there, the balloon
    // bounces off it, touching it — and its sides and top the page's own edges, full bleed.
    lineY: height + 0.5,
    edge: 0,
    balloonW: BALLOON_W,
    balloonH: BALLOON_W * 1.2,
    savedScale: 1 / NEAREST,
  };
  // At its edge, but wholly on the page: the edges are walls it bounces off.
  const halfW = stage.balloonW / 2;
  const halfH = stage.balloonH / 2;
  const x = Math.min(width - halfW, Math.max(halfW, width * entry.x));
  const y = Math.min(height - halfH * 2, Math.max(halfH, height * entry.y));
  const knotY = y + stage.balloonH / 2 + 5;
  const sx = Array.from({ length: STRING_POINTS }, () => x);
  const sy = Array.from({ length: STRING_POINTS }, (_, i) => knotY + i * segmentLength(stage, 1));
  return {
    phase: "over",
    time: 0,
    stage,
    pairs: [
      {
        question: "",
        right: 0,
        marked: -1,
        markedAt: 0,
        start: 0,
        riseMs: RISE.riseMs,
        outcome: 0,
      },
    ],
    balloons: [
      {
        pair: 0,
        side: 0,
        mode: MODE.free,
        // Adrift from the start: never a balloon just saved, rising away.
        drifting: true,
        label,
        ...(note !== null && { note }),
        x,
        y,
        vx: Math.cos(entry.heading) * entry.speed,
        vy: Math.sin(entry.heading) * entry.speed,
        angle: 0,
        scale: 1,
        phase: 0.5,
        depth: 1,
        spin: 0,
        poke: 0,
        pokeV: 0,
        nudge: 0,
        nudgeV: 0,
        sx,
        sy,
        px: [...sx],
        py: [...sy],
        paint: [],
        flecks: [],
        tentative: -1,
        tentativeFlecks: -1,
      },
    ],
    drops: [],
    splats: [],
    drips: [],
    scraps: [],
    glass: [],
    gains: [],
    score: 0,
    stroke: { balloon: -1, lastX: 0, lastY: 0, length: 0, count: 0, startedAt: 0 },
    events: { marks: 0, touches: 0, pops: 0, bursts: 0, saves: 0, shortStrokes: 0 },
  };
}

/**
 * One step of the page's background, `ms` into it: the balloon adrift, and
 * — for one that burst — its burst when its time comes, its paint flying
 * and landing. Whether it burst this step is returned, for its knock.
 */
export function stepDrifter(game: RiseGame, rose: boolean, ms: number, dt: number): boolean {
  "worklet";
  game.time += dt;
  let burst = false;
  const b = game.balloons[0]!;
  // Its blot never lands on the words: over them, it waits to burst till it's drifted clear.
  const overWords = inKeptClear(game.stage, b.x, b.y, game.stage.balloonW * BURST_REACH);
  if (!rose && b.mode === MODE.free && ms >= BURST_AFTER_MS && !overWords) {
    burstBalloon(game, 0);
    burst = true;
  }
  stepBalloons(game, dt);
  stepDamage(game, dt);
  return burst;
}

/** The background as it ends, at once, for a still page (Reduce Motion): a burst one already landed. */
export function settleDrifter(game: RiseGame, rose: boolean): void {
  "worklet";
  if (rose) return;
  burstBalloon(game, 0);
  for (let i = 0; i < 150; i += 1) {
    game.time += 1000 / 60;
    stepBalloons(game, 1000 / 60);
    stepDamage(game, 1000 / 60);
  }
}

/** Whether a touch at (x, y) lands on the balloon, while it's whole. */
export function touchesDrifter(game: RiseGame, x: number, y: number): boolean {
  "worklet";
  const b = game.balloons[0]!;
  return b.mode === MODE.free && touchesBalloon(b, game, x, y);
}

/** A finger takes hold of it where it touched: it stops, giving under the touch. */
export function holdDrifter(game: RiseGame, x: number, y: number): void {
  "worklet";
  const b = game.balloons[0]!;
  b.held = true;
  b.gripX = b.x - x;
  b.gripY = b.y - y;
  b.vx = 0;
  b.vy = 0;
  b.restUntil = 0;
  b.thrown = false;
  b.pokeV += HAND.squash;
}

/** The finger moves, at (vx, vy) points/ms: the balloon goes with it, its grip kept, never off the page. */
export function dragDrifter(game: RiseGame, x: number, y: number, vx: number, vy: number): void {
  "worklet";
  const b = game.balloons[0]!;
  if (!b.held) return;
  const halfW = (game.stage.balloonW / 2) * b.scale;
  const halfH = (game.stage.balloonH / 2) * b.scale;
  b.x = Math.max(halfW, Math.min(game.stage.width - halfW, x + (b.gripX ?? 0)));
  b.y = Math.max(halfH, Math.min(game.stage.height - halfH, y + (b.gripY ?? 0)));
  b.vx = vx;
  b.vy = vy;
}

/**
 * Let go, the finger going at (vx, vy) points/ms: barely moving, it stops
 * dead a beat (a tap does this); flung, it flies at the finger's speed —
 * capped — spinning by how far off its middle it was thrown. Whether it
 * stopped is returned, for its knock.
 */
export function releaseDrifter(game: RiseGame, vx: number, vy: number): boolean {
  "worklet";
  const b = game.balloons[0]!;
  if (!b.held) return false;
  b.held = false;
  const speed = Math.hypot(vx, vy);
  if (speed < HAND.still) {
    b.vx = 0;
    b.vy = 0;
    b.restUntil = game.time + HAND.restMs;
    return true;
  }
  const keep = Math.min(1, HAND.fastest / speed);
  b.vx = vx * keep;
  b.vy = vy * keep;
  b.thrown = true;
  // The finger's place from the middle, crossed with its throw: a flick off-centre spins it.
  const fromX = -(b.gripX ?? 0);
  const fromY = -(b.gripY ?? 0);
  b.spin += (fromX * b.vy - fromY * b.vx) * HAND.spin;
  return false;
}
