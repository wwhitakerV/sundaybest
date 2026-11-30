/**
 * Where each band runs round its axis, as a latitude (radians): the middle
 * one first, then one well to either side — far apart, and the same on
 * every plan.
 */
export const BAND_LATS = [0, -0.62, 0.62] as const;
/** A line's height, against its letters' size: an even, open leading. */
export const LEADING = 1.55;
/** Room kept above the top band and below the bottom one, in radians. */
const MARGIN = 0.05;

/**
 * How the inscription's image is laid out, `width` wide: its letters' size,
 * so a line of `letters` (each `advance` of the size across, in an
 * even-width face) runs exactly once round; how far a band reaches either
 * side of its middle (`bandHalf`, radians); the latitudes it covers (±`span`,
 * only the bands' — nothing else is drawn on it); its height, so its pixels
 * are as tall as they're wide and letters keep their shape; and where a
 * latitude falls on it (`yOf`).
 */
export function inscriptionGeometry(input: {
  width: number;
  letters: number;
  lines: number;
  advance: number;
}) {
  const { width, letters, lines, advance } = input;
  const size = width / (letters * advance);
  const perRadian = width / (Math.PI * 2);
  const bandHalf = (lines * LEADING * size) / 2 / perRadian;
  const reach = Math.max(...BAND_LATS.map(Math.abs)) + bandHalf + MARGIN;
  // Whole pixels tall, and the latitudes it covers worked back from them, so it stays true.
  const height = Math.ceil(reach * 2 * perRadian);
  const span = height / 2 / perRadian;
  return { size, bandHalf, span, height, yOf: (lat: number) => (lat + span) * perRadian };
}
