import {
  FilterMode,
  MipmapMode,
  Skia,
  type SkCanvas,
  type SkImage,
} from "@shopify/react-native-skia";

import { CROSS_HEIGHT } from "../logic/cross-view";
import { hoverAt, hoverEase } from "../logic/piece-hover";
import type { PlanetLook, PlanetMoment } from "./draw-planet";
import { drawCross } from "./draw-cross";
import { MIST_REACH } from "./mist";
import { drawMist } from "./nebula-effect";

/**
 * A piece of the open shell drawn once into an image (`makePieceSprites`):
 * where its image lies round the planet's middle, in points (`left`, `top`,
 * `width`, `height`), how near the eye it is (`z`, for the order they're
 * drawn in), and which piece it is (`index`, for its own hover).
 */
export type PieceSprite = {
  image: SkImage;
  index: number;
  left: number;
  top: number;
  width: number;
  height: number;
  z: number;
};

/**
 * The open shell at rest, its pieces hovering (`hoverAt`, the moment's `now`
 * ms into its clock, eased in from when they came to rest, `look.restsAt`):
 * the light within behind them, then each piece's image — the farthest first
 * — and the cross among them, still rising in if it is (`moment.cross`),
 * opened `r` across — what it makes for the frame put in the moment's `bin`. Nothing traced again: only images moved a few points, so it costs
 * next to nothing a frame.
 */
export function drawHovering(
  canvas: SkCanvas,
  cx: number,
  cy: number,
  r: number,
  look: PlanetLook,
  sprites: readonly PieceSprite[],
  moment: PlanetMoment,
): void {
  "worklet";
  const { now, bin } = moment;
  const cross = () => drawCross(canvas, cx, cy, r * CROSS_HEIGHT, look, bin, moment.cross);
  drawMist(canvas, cx, cy, r * MIST_REACH, look.mistImage, 1);
  const paint = Skia.Paint();
  const eased = hoverEase(now - (look.restsAt ?? now));
  let crossed = false;
  for (const sprite of sprites) {
    if (!crossed && sprite.z >= 0) {
      cross();
      crossed = true;
    }
    const [hx, hy] = hoverAt(sprite.index, now);
    const dx = hx * eased;
    const dy = hy * eased;
    canvas.drawImageRectOptions(
      sprite.image,
      Skia.XYWHRect(0, 0, sprite.image.width(), sprite.image.height()),
      Skia.XYWHRect(cx + sprite.left + dx, cy + sprite.top + dy, sprite.width, sprite.height),
      FilterMode.Linear,
      MipmapMode.None,
      paint,
    );
  }
  if (!crossed) cross();
}
