/**
 * vIdeal's one light, read off the reference, whose faces turn from
 * near-white where they meet the light (#F9F7F4 on the eye's upper right)
 * to deep in their own shade (#837057 on its left): low and to the right.
 */

/** The light: from the right and a little above (azimuth, degrees, screen axes), low over the page (elevation, degrees). */
const LIGHT_AT = { azimuth: -45, elevation: 30 };

/** Toward the light, in the screen's axes (y down, z out of the page): a unit vector. */
export const RELIEF_LIGHT = (() => {
  const az = (LIGHT_AT.azimuth * Math.PI) / 180;
  const el = (LIGHT_AT.elevation * Math.PI) / 180;
  return { x: Math.cos(az) * Math.cos(el), y: Math.sin(az) * Math.cos(el), z: Math.sin(el) };
})();
