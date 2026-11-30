/**
 * What never changes about it: the light, from the upper left; its axis's
 * tilt (45°, so it rolls up and to the right); and its plain tone near its
 * poles (the map's own average). How it's lit and toned is its whiteness
 * (`planetSurface`).
 */
export const SURFACE = {
  light: [-0.46, -0.56, 0.69],
  tilt: -Math.PI / 4,
  poleTone: [0.914, 0.902, 0.886],
};
