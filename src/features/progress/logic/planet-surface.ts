/** How the planet's surface is lit and toned: every level its whiteness moves together. */
export type PlanetSurface = {
  /** How much its ridges catch the light. */
  bump: number;
  /** How bright its shade, and how much brighter its lit side. */
  ambient: number;
  diffuse: number;
  /** How dark its rim, against its middle (1, none). */
  rim: number;
  /** How much of the map's faint warmth is taken out (0–1), so it never turns cream. */
  neutral: number;
};

/** The planet at its greyest (0): soft plaster, the map's own tone. */
const GREY: PlanetSurface = { bump: 9, ambient: 0.74, diffuse: 0.34, rim: 0.86, neutral: 0 };
/** At its whitest (1): neutral white plaster, never pushed past white, its ridges still showing. */
const WHITE: PlanetSurface = { bump: 11, ambient: 0.83, diffuse: 0.3, rim: 0.9, neutral: 0.75 };

/** The planet's whiteness as built: most of the way to white, a little of its grey kept (tuned on the phone). */
export const PLANET_WHITENESS = 0.8;

/**
 * The planet's surface for a whiteness (0 grey … 1 white): one control,
 * moving every level that makes it read lighter — its shade and lit side,
 * its rim, the warmth taken out, its ridges — together, so it never turns
 * flat, blown out or cream on the way.
 */
export function planetSurface(whiteness: number): PlanetSurface {
  const t = Math.min(1, Math.max(0, whiteness));
  const at = (key: keyof PlanetSurface) => GREY[key] + (WHITE[key] - GREY[key]) * t;
  return {
    bump: at("bump"),
    ambient: at("ambient"),
    diffuse: at("diffuse"),
    rim: at("rim"),
    neutral: at("neutral"),
  };
}
