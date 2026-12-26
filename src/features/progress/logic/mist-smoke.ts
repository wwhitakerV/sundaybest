import { motion } from "@/theme";

const { rampMs, loosenMs, loosen } = motion.film.mist;

/** 0–1, quick at first and slowing: smoke let go. Worklet. */
function release(from: number, length: number, value: number): number {
  "worklet";
  const t = Math.min(1, Math.max(0, (value - from) / length));
  return 1 - (1 - t) ** 3;
}

/**
 * How alive a finished plan's mist is: how far it's stirred (`stir`, 0–1,
 * how much it drifts and billows), how far the live mist shows over the
 * still one (`blend`, 0–1), how long it has drifted (`seconds`), and how far
 * its edge has loosened outward (`loosen`, against its reach).
 */
export type MistSmoke = { stir: number; blend: number; seconds: number; loosen: number };

/** The mist at rest: the still image, exactly as it's always drawn. */
export const STILL_MIST: MistSmoke = { stir: 0, blend: 0, seconds: 0, loosen: 0 };

/** 0–1, eased in and out. Worklet. */
function smooth(from: number, length: number, value: number): number {
  "worklet";
  const t = Math.min(1, Math.max(0, (value - from) / length));
  return t * t * (3 - 2 * t);
}

/**
 * A finished plan's mist as its film plays, `sinceTap` and the film's clock
 * (`filmTime`, ms) from the tap: exactly as it was at the tap, then easing
 * into drifting like smoke where it is, its edge letting go quickly then
 * slowing, like a lid lifted off it, and holding there; drifting on through the film, on the film's clock once
 * that's running. As the film closes (`leaving`, 0–1) it settles back into
 * the still mist — the live one fading over it, never running backwards —
 * and it's the still mist while the planet's out of sight (`shown`, 0). Worklet.
 */
export function mistSmoke(input: {
  sinceTap: number;
  filmTime: number;
  leaving: number;
  shown: number;
}): MistSmoke {
  "worklet";
  const ms = Math.max(input.sinceTap, input.filmTime);
  const stir = smooth(0, rampMs, ms);
  const settling = 1 - smooth(0, 1, input.leaving);
  return {
    stir,
    blend: input.shown > 0 ? stir * settling : 0,
    seconds: ms / 1000,
    loosen: loosen * release(0, loosenMs, ms),
  };
}
