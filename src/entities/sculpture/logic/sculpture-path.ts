import { mulberry32 } from "@/utils/random/mulberry32";

/** A place on the sphere, in its own turning frame: longitude and latitude, in radians. */
export type SpherePoint = { lon: number; lat: number };

const TAU = Math.PI * 2;
/** How far round the sphere the whole path winds: a little over a turn, so it wraps and returns. */
const SWEEP = TAU * 1.3;
/** How far from the equator it may wander: clear of the poles, where the surface eases to plain. */
const MAX_LAT = 0.6;
/** How finely the whole path is sampled, shared out across the days. */
const SAMPLES = 84;
/** Never fewer than this many points along a day's stretch. */
const MIN_DAY_SAMPLES = 4;

/**
 * The plan's one path round the sphere, as a function of how far along it is
 * (0–1): set wholly by the seed, never by the plan's length — a plan of one
 * day or seven runs the same path, shared out differently. It winds a little
 * over a turn, its latitude a sum of two gentle waves.
 */
export function planPath(seed: number): (along: number) => SpherePoint {
  const random = mulberry32(seed);
  const start = random() * TAU;
  const direction = random() < 0.5 ? -1 : 1;
  const first = 0.2 + random() * 0.25;
  const second = (MAX_LAT - first) * random();
  const firstWaves = 0.8 + random() * 1.2;
  const secondWaves = 2 + random() * 2;
  const firstPhase = random() * TAU;
  const secondPhase = random() * TAU;
  return (along) => ({
    lon: start + direction * SWEEP * along,
    lat:
      first * Math.sin(TAU * firstWaves * along + firstPhase) +
      second * Math.sin(TAU * secondWaves * along + secondPhase),
  });
}

/**
 * A day's stretch of the path (`day` of `days`, from 1): its share of the
 * path, sampled — its first point exactly the day before's last.
 */
export function dayStretch(
  path: (along: number) => SpherePoint,
  day: number,
  days: number,
): SpherePoint[] {
  const count = Math.max(MIN_DAY_SAMPLES, Math.ceil(SAMPLES / days)) + 1;
  return Array.from({ length: count }, (_, index) =>
    // `(day - 1 + 1) / days` at the end is exactly the next day's `day / days` at its start.
    path((day - 1 + index / (count - 1)) / days),
  );
}
