import type { SpherePoint } from "./sculpture-path";

const TAU = Math.PI * 2;
/** How far from the equator a part may start: clear of the poles, where the surface eases to plain. */
const MAX_LAT = 0.8;
/** No part's points reach further than this from the equator. */
const LIMIT_LAT = 0.95;
/** The share of a day's parts that gather round its stretch of the path; the rest land anywhere. */
const NEAR = 0.55;
/** How far from its stretch a gathered part may start, in radians. */
const NEAR_REACH = 0.45;
/** How many points a part's own short line is sampled at. */
const POINTS = 8;

/** A number between two, from a part's own random sequence. */
export function between(random: () => number, low: number, high: number): number {
  return low + (high - low) * random();
}

/** The same longitude, brought into one turn (−π to π): every part is drawn round it from there. */
function wrapped(lon: number): number {
  return ((((lon + Math.PI) % TAU) + TAU) % TAU) - Math.PI;
}

function clampLat(lat: number, limit: number): number {
  return Math.max(-limit, Math.min(limit, lat));
}

/**
 * Where a part starts: most often near its day's stretch of the path, so the
 * day still reads as a journey, otherwise anywhere on the sphere (spread
 * evenly by area, not bunched at the poles), so by the end the whole surface
 * is reworked, not one band of it.
 */
export function partStart(random: () => number, stretch: readonly SpherePoint[]): SpherePoint {
  if (random() < NEAR) {
    const on = stretch[Math.floor(random() * stretch.length)] ?? { lon: 0, lat: 0 };
    return {
      lon: wrapped(on.lon + between(random, -NEAR_REACH, NEAR_REACH)),
      lat: clampLat(on.lat + between(random, -NEAR_REACH, NEAR_REACH), MAX_LAT),
    };
  }
  return {
    lon: between(random, -Math.PI, Math.PI),
    lat: Math.asin(between(random, -1, 1) * Math.sin(MAX_LAT)),
  };
}

/**
 * A part's own short line across the surface, `length` radians long from
 * `start`: a random heading, gently bending. A degree of longitude is
 * narrower away from the equator, so it's stepped wider there to keep the
 * line's true length.
 */
export function partLine(random: () => number, start: SpherePoint, length: number): SpherePoint[] {
  const heading = random() * TAU;
  const bend = between(random, -1.2, 1.2);
  const step = length / (POINTS - 1);
  const points = [start];
  let { lon, lat } = start;
  for (let index = 1; index < POINTS; index += 1) {
    const towards = heading + (bend * index) / POINTS;
    lat = clampLat(lat + Math.sin(towards) * step, LIMIT_LAT);
    lon += (Math.cos(towards) * step) / Math.max(0.3, Math.cos(lat));
    points.push({ lon, lat });
  }
  return points;
}

/**
 * How large a part is (0–1): a few large forms, more middling ones, and
 * many small details — so the surface gathers detail at every scale.
 */
export function partSize(random: () => number): number {
  const tier = random();
  if (tier < 0.2) return between(random, 0.85, 1);
  if (tier < 0.5) return between(random, 0.5, 0.7);
  return between(random, 0.25, 0.4);
}

/** Day `day` of `days`'s share of `total`, so every day's shares add up to exactly `total`. */
export function dayShare(total: number, day: number, days: number): number {
  return Math.floor((total * day) / days) - Math.floor((total * (day - 1)) / days);
}
