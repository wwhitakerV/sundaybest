import { Skia, type SkCanvas } from "@shopify/react-native-skia";

import { CROSS_HEIGHT } from "../logic/cross-view";
import { pieceDrift } from "../logic/piece-hover";
import { openedScale, pieceTransform } from "../logic/plate-layout";
import type { PlanetLook, PlanetMoment } from "./draw-planet";
import { MIST_REACH } from "./mist";
import { drawCross } from "./draw-cross";
import { drawMist } from "./nebula-effect";
import { SURFACE } from "./planet-light";
import { planetShader } from "./planet-shader";

/** How far round each piece its pass is drawn past the piece itself, against the radius. */
const MARGIN = 0.08;

/**
 * The planet broken open (`opened`, 0–1): every piece of its shell traced in
 * 3D where it now is — moved out along the way it lies, swung open about its
 * own hinge (`pieceTransform`) — each drawn only round where it can be, the
 * farthest first; and between the far pieces and the near ones, the light
 * within, a red mist, seen through the gaps. The whole planet drawn that much
 * smaller first (`openedScale`), so opened it rests only a little wider
 * than the ball — its reach only ever growing as it opens. Once they've come
 * to rest, each piece drifts as its resting image does (`pieceDrift`).
 */
export function drawOpened(
  canvas: SkCanvas,
  cx: number,
  cy: number,
  radius: number,
  look: PlanetLook,
  moment: PlanetMoment,
  opened: number,
): void {
  "worklet";
  const r = radius * openedScale(opened);
  const turn = { around: look.crackAround, mirror: look.crackMirror, flip: look.crackFlip };
  const pieces = look.plates
    .map((plate, index) => {
      const push = look.pushes[index] ?? 0;
      const piece = pieceTransform(
        plate,
        turn,
        moment.spin,
        SURFACE.tilt,
        opened,
        push,
        look.spread,
      );
      const [px = 0, py = 0, pz = 0] = piece.pivot;
      const [sx = 0, sy = 0, sz = 0] = piece.shift;
      // Drifting as its resting image does, once the pieces have come to rest.
      const [dx, dy] = pieceDrift(index, moment.now, look.restsAt);
      return { plate, piece, x: px + sx, y: py + sy, z: pz + sz, dx, dy };
    })
    .sort((a, b) => a.z - b.z);

  // The light within, behind every piece: each adds the mist in front of it itself, as it
  // moves through it, so none ever snaps from behind the light to before it.
  const live = moment.smoke && { smoke: moment.smoke, shader: look.mist };
  drawMist(canvas, cx, cy, r * MIST_REACH, look.mistImage, opened, moment.bin, live);
  // The cross stands at the middle: the pieces behind it drawn first, then it, then those before it.
  let crossed = false;
  const cross = () => drawCross(canvas, cx, cy, r * CROSS_HEIGHT, look, moment.bin, moment.cross);
  for (const { plate, piece, x, y, z, dx, dy } of pieces) {
    if (!crossed && z >= 0) {
      cross();
      crossed = true;
    }
    const [px, py] = [cx + dx, cy + dy];
    const shader = planetShader(look, moment, px, py, r, plate.grey / 255, opened, piece);
    if (!shader) continue;
    const paint = Skia.Paint();
    moment.bin.push(shader, paint);
    paint.setShader(shader);
    // Every point of a piece stays within this much of its middle, however it's turned.
    const reach = (2 * Math.sin(Math.min(Math.PI, plate.spread) / 2) + MARGIN) * r;
    canvas.drawRect(
      Skia.XYWHRect(px + x * r - reach, py + y * r - reach, reach * 2, reach * 2),
      paint,
    );
  }
  if (!crossed) cross();
}
