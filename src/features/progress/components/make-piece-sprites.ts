import { Skia } from "@shopify/react-native-skia";

import { CROSS_AT_REST } from "../logic/cross-entrance";
import { pieceBounds } from "../logic/piece-bounds";
import { pieceTransform } from "../logic/plate-layout";
import type { PlanetLook } from "./draw-planet";
import type { PieceSprite } from "./draw-hovering";
import { SURFACE } from "./planet-light";
import { planetShader } from "./planet-shader";

/**
 * Each piece of an open shell drawn once into an image of its own, at rest
 * (`look.brokeAt`, `look.pushes`), opened `r` across, at the screen's
 * `density` — on the GPU, then kept as plain pixels any thread can draw —
 * cropped tight round it (`pieceBounds`), and ordered farthest first: for it
 * to hover without being traced again (`drawHovering`). Null if it can't be
 * drawn; never on the UI thread.
 */
export function makePieceSprites(
  look: PlanetLook,
  spin: number,
  r: number,
  density: number,
): PieceSprite[] | null {
  const turn = { around: look.crackAround, mirror: look.crackMirror, flip: look.crackFlip };
  const moment = {
    bin: [],
    spin,
    breath: 0.5,
    drift: 0.5,
    grow: 1,
    burst: 1,
    now: 0,
    cross: CROSS_AT_REST,
  };
  const sprites: PieceSprite[] = [];
  for (const [index, plate] of look.plates.entries()) {
    const push = look.pushes[index] ?? 0;
    const bounds = pieceBounds(index, turn, spin, SURFACE.tilt, push, look.spread);
    const left = bounds.left * r;
    const top = bounds.top * r;
    const width = Math.max(1, (bounds.right - bounds.left) * r);
    const height = Math.max(1, (bounds.bottom - bounds.top) * r);
    // In Display P3, as the planet's canvas is: an untagged image would be read as sRGB and
    // converted, its reds coming out duller than the live pieces'.
    const surface = Skia.Surface.MakeOffscreen(
      Math.ceil(width * density),
      Math.ceil(height * density),
      { colorSpace: "display-p3" },
    );
    const piece = pieceTransform(plate, turn, spin, SURFACE.tilt, 1, push, look.spread);
    const shader = planetShader(look, moment, 0, 0, r, plate.grey / 255, 1, piece);
    if (!surface || !shader) {
      surface?.dispose();
      sprites.forEach((sprite) => sprite.image.dispose());
      return null;
    }
    const canvas = surface.getCanvas();
    canvas.clear(Skia.Color("transparent"));
    canvas.scale(density, density);
    canvas.translate(-left, -top);
    const paint = Skia.Paint();
    paint.setShader(shader);
    canvas.drawRect(Skia.XYWHRect(left, top, width, height), paint);
    surface.flush();
    const snapshot = surface.makeImageSnapshot();
    const image = snapshot.makeNonTextureImage();
    snapshot.dispose();
    shader.dispose();
    paint.dispose();
    surface.dispose();
    if (!image) continue;
    const [, , pz = 0] = piece.pivot;
    sprites.push({ image, index, left, top, width, height, z: pz + piece.shift[2] });
  }
  return sprites.sort((a, b) => a.z - b.z);
}
