import type { SkShader } from "@shopify/react-native-skia";

import type { PlanetLook, PlanetMoment } from "./draw-planet";
import { SURFACE } from "./planet-light";
import { PLANET_EFFECT } from "./planet-effect";

/** Where a broken-off piece is (`pieceTransform`): turned row by row, moved out, about its middle. */
type Piece = { rows: readonly number[]; shift: readonly number[]; pivot: readonly number[] };
/** The whole planet: nothing turned or moved. */
const WHOLE: Piece = { rows: [1, 0, 0, 0, 1, 0, 0, 0, 1], shift: [0, 0, 0], pivot: [0, 0, 0] };

/**
 * The planet's shader for one pass: centred at (`cx`, `cy`), `radius` across
 * — the whole planet (`onlyPlate` −1), or, broken open, only the plate of that
 * grey (0–1), traced where it now is (`piece`) — its uniforms in the order
 * the shader declares them.
 */
export function planetShader(
  look: PlanetLook,
  moment: PlanetMoment,
  cx: number,
  cy: number,
  radius: number,
  onlyPlate: number,
  opened: number,
  piece?: Piece,
): SkShader | null {
  "worklet";
  // The whole planet unless a piece is given: named here in the body, so the UI thread has it.
  const where = piece ?? WHOLE;
  if (!PLANET_EFFECT) return null;
  const [lx = 0, ly = 0, lz = 1] = SURFACE.light;
  const length = Math.hypot(lx, ly, lz);
  return PLANET_EFFECT.makeShaderWithChildren(
    [
      cx,
      cy,
      radius,
      moment.spin,
      look.mapWidth,
      look.mapHeight,
      lx / length,
      ly / length,
      lz / length,
      look.surface.bump,
      look.surface.ambient,
      look.surface.diffuse,
      look.surface.rim,
      look.surface.neutral,
      SURFACE.tilt,
      ...SURFACE.poleTone,
      look.reliefWidth,
      look.reliefHeight,
      look.reliefDepth,
      moment.grow,
      look.textWidth,
      look.textHeight,
      look.textDepth,
      ...look.bandEast,
      ...look.bandUp,
      ...look.bandFront,
      look.bandSign,
      look.textSpan,
      look.bandHalf,
      look.crackWidth,
      look.crackHeight,
      look.crackAround,
      look.crackMirror,
      look.crackFlip,
      look.crackFrom,
      look.crackTo,
      look.glow[0] ?? 1,
      look.glow[1] ?? 1,
      look.glow[2] ?? 1,
      onlyPlate,
      opened,
      ...look.reliefUnscale,
      ...where.rows,
      ...where.shift,
      ...where.pivot,
    ],
    [look.map, look.reliefFrom, look.reliefTo, look.textFrom, look.textTo, look.cracks, look.mist],
  );
}
