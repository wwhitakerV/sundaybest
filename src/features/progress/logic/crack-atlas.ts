/**
 * How the crack map (`npm run build:cracks`) is laid out: one grey image, so
 * a phone's colour management — which treats any image as a photo, and can
 * mix one colour channel into another — can only bend its greys, never mix
 * them. Its first rows are a ramp of every grey, black to white across, which
 * the planet reads to undo that bending. Under them, how near a crack each
 * place is (full detail); and under that, side by side at half detail, when
 * each place cracks open and which plate it's on. `scripts/cracks/build.mjs`
 * writes it to this layout.
 */
export const CRACK_ATLAS = {
  width: 2048,
  /** The surface laid flat, as the planet's map is: twice as wide as it's tall. */
  mapHeight: 1024,
  /** Rows of the grey ramp, at the top. */
  rampRows: 2,
  /** Where the half-detail rows (when it opens, which plate) start. */
  halfTop: 2 + 1024,
  height: 2 + 1024 + 512,
} as const;
