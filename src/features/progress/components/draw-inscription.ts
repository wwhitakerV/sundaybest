import { PaintStyle, Skia, type SkImage, type SkTypeface } from "@shopify/react-native-skia";

import { BAND_LATS, LEADING, inscriptionGeometry } from "../logic/inscription-geometry";

/**
 * The inscription's width: a line runs once round in it, so it's finer than
 * the relief's — crisp letters at the size they're seen. A small planet
 * needs far less.
 */
export const INSCRIPTION_WIDTH = { full: 3072, small: 768 } as const;

/** How far one letter of `typeface` steps across, as a share of its size: the same for every letter of an even-width face. */
export function advanceOf(typeface: SkTypeface): number {
  const probe = Skia.Font(typeface, 100);
  return (probe.getGlyphWidths(probe.getGlyphIDs("M"))[0] ?? 60) / 100;
}

/**
 * The inscription laid flat in its bands' own frame — longitude round their
 * axis across, latitude down, only as tall as the bands need
 * (`inscriptionGeometry`) — each band's lines set in `typeface` at the one
 * size that makes a line run exactly once round: every column lines up and
 * the lines meet themselves at the seam. White where a letter is, black
 * elsewhere: read by the planet's shader as letters cut in. Blank with no
 * face to set them in. Made once when the words change, never as it turns.
 */
export function makeInscription(
  bands: readonly (readonly string[])[],
  width: number,
  typeface: SkTypeface | null,
): SkImage | null {
  const letters = bands[0]?.[0]?.length ?? 0;
  const lines = bands[0]?.length ?? 1;
  const advance = typeface ? advanceOf(typeface) : 0.6;
  const geometry = inscriptionGeometry({ width, letters: Math.max(1, letters), lines, advance });
  const surface = Skia.Surface.Make(width, geometry.height);
  if (!surface) return null;
  const canvas = surface.getCanvas();
  canvas.clear(Skia.Color("black"));
  if (typeface && letters > 0) {
    const { size } = geometry;
    const font = Skia.Font(typeface, size);
    const paint = Skia.Paint();
    paint.setStyle(PaintStyle.Fill);
    paint.setColor(Skia.Color("white"));
    paint.setAntiAlias(true);
    bands.forEach((band, index) => {
      const middle = geometry.yOf(BAND_LATS[index] ?? 0);
      band.forEach((line, row) => {
        if (!line.trim()) return;
        const baseline = middle + (row - (band.length - 1) / 2) * size * LEADING + size * 0.35;
        canvas.drawText(line, 0, baseline, paint, font);
      });
    });
  }
  surface.flush();
  const image = surface.makeImageSnapshot();
  // The image keeps its own pixels: the surface it was drawn on can go at once.
  surface.dispose();
  return image;
}
