import {
  BlurStyle,
  Skia,
  type SkCanvas,
  type SkColor,
  type SkImage,
  type SkShader,
} from "@shopify/react-native-skia";

import { burstShape } from "../logic/burst-shape";
import type { CrossEntrance } from "../logic/cross-entrance";
import { openedScale } from "../logic/plate-layout";
import type { PlanetSurface } from "../logic/planet-surface";
import type { CrossStyle } from "./draw-cross";
import { drawEdgeLight } from "./draw-edge-light";
import type { MistSmoke } from "../logic/mist-smoke";
import { drawHovering, type PieceSprite } from "./draw-hovering";
import { drawOpened } from "./draw-opened";
import { RAY_REACH } from "./planet-rays";
import { PLANET_EFFECT } from "./planet-effect";
import { planetShader } from "./planet-shader";

/** Its shadow on the page, down and right of the light: soft, faint, drifting a touch. */
export const PLANET_SHADOW = { dx: 6, dy: 12, blur: 16, opacity: 0.12, drift: 3 };
/** How far its shadow's blur reaches past the planet's edge: three of its sigmas, all but gone. */
export const SHADOW_PAD = PLANET_SHADOW.blur * 3;

export type PlanetLook = {
  map: SkShader;
  /** The sculpture's relief before the newest formation, and with it (`makeRelief`); one blank image when none. */
  reliefFrom: SkShader;
  reliefTo: SkShader;
  reliefWidth: number;
  reliefHeight: number;
  /** What the shader multiplies each relief channel by, to read its heights back at full size. */
  reliefUnscale: number[];
  /** How deep the formations read: how far their slopes tip the surface. */
  reliefDepth: number;
  /** The inscription before the newest step's words, and with them (`makeInscription`); one blank image when none. */
  textFrom: SkShader;
  textTo: SkShader;
  textWidth: number;
  textHeight: number;
  /** How deep its letters are cut. */
  textDepth: number;
  /** The bands' frame: its axes in the screen's frame (`bandFrame`), and which way round its letters slide. */
  bandEast: number[];
  bandUp: number[];
  bandFront: number[];
  bandSign: number;
  /** The latitudes the inscription's image covers round its axis (±, radians), and half a band's height. */
  textSpan: number;
  bandHalf: number;
  /** The crack map every planet shares (`useCrackMap`), its size, and this plan's turn of it (`crackTurn`). */
  cracks: SkShader;
  crackWidth: number;
  crackHeight: number;
  crackAround: number;
  crackMirror: number;
  crackFlip: number;
  /** How far the shell had cracked before the newest step, and has now (0–1). */
  crackFrom: number;
  crackTo: number;
  /** The plan's mist, drawn once (`makeMist`): as an image, and as a shader each piece reads. */
  mistImage: SkImage;
  mist: SkShader;
  /** The cross at the heart of the broken shell: which, and the ornate one's art once it's loaded. */
  crossStyle: CrossStyle;
  crossArt: SkImage | null;
  /** The light within, shining through the cracks and the shell broken open: the red of its edge's light. */
  glow: SkColor;
  /** Which way each plate of shell lies (`crack-plates.json`), for it to move out along as it breaks open. */
  plates: readonly { grey: number; x: number; y: number; z: number; spread: number }[];
  /** How far it had broken open before the newest step, and has now (0–1, `shellOpened`). */
  openedFrom: number;
  openedTo: number;
  /** How far the planet had turned when its shell broke, where it stays; null while it holds (`useOpenShell`). */
  brokeAt: number | null;
  /** When its pieces came to rest, on the planet's clock (ms): where their hover eases in from. */
  restsAt: number | null;
  /** How far each piece in the cross's way is pushed aside (`crossPushes`), by its place in `plates`. */
  pushes: readonly number[];
  /** How much further across than up and down its broken shell spreads (`spreadFor`): 1, as far. */
  spread: number;
  /** Each piece at rest as an image, to hover (`makePieceSprites`); null until there are. */
  sprites: readonly PieceSprite[] | null;
  mapWidth: number;
  mapHeight: number;
  red: SkColor;
  shadow: SkColor;
  /** Its shadow blurred once into an image (`makeShadowImage`), drawn as it is; null blurs it live. */
  shadowImage: SkImage | null;
  surface: PlanetSurface;
};

/**
 * Its moment: how far it's turned (radians), the glow's breath (0–1), the
 * shadow's drift (0–1), how far the newest formation has grown (0–1), how
 * far through its burst the shell is, when it breaks open (0–1,
 * `burstShape`), how long its clock has run (ms, for its pieces' hover),
 * and how far the cross has faded and risen into view (`cross`, `crossPose`);
 * and where what's made for this frame alone is put (`bin`), to be freed once
 * it's recorded.
 */
export type PlanetMoment = {
  bin: { dispose: () => void }[];
  spin: number;
  breath: number;
  drift: number;
  grow: number;
  burst: number;
  now: number;
  cross: CrossEntrance;
  /** Its mist come alive (`mistSmoke`, a finished plan's film); absent, the mist is still. */
  smoke?: MistSmoke;
};

/** How much the shell gathers in on itself as it strains, just before it bursts, against its radius. */
const GATHER = 0.03;

/**
 * The planet at a moment, `size` across, its top left at (`x`, `y`): its
 * shadow on the page, the turning sphere, and the red light round its edge
 * as far as `lit` (0–1), its glow breathing.
 */
export function drawPlanet(
  canvas: SkCanvas,
  x: number,
  y: number,
  size: number,
  lit: number,
  look: PlanetLook,
  moment: PlanetMoment,
): void {
  "worklet";
  if (!PLANET_EFFECT) return;
  const radius = size / 2;
  const cx = x + radius;
  const cy = y + radius;
  const circle = Skia.XYWHRect(x, y, size, size);

  const { dx, dy, blur, drift } = PLANET_SHADOW;
  canvas.save();
  canvas.translate(dx + drift * (moment.drift - 0.5), dy - drift * 0.5 * (moment.drift - 0.5));
  const shadow = look.shadowImage;
  if (shadow) {
    // Blurred once, ahead of time: blurring every frame is the frame's dearest work.
    const from = Skia.XYWHRect(0, 0, shadow.width(), shadow.height());
    const across = size + SHADOW_PAD * 2;
    const plain = Skia.Paint();
    moment.bin.push(plain);
    const to = Skia.XYWHRect(x - SHADOW_PAD, y - SHADOW_PAD, across, across);
    canvas.drawImageRect(shadow, from, to, plain);
  } else {
    const shade = Skia.Paint();
    const soft = Skia.MaskFilter.MakeBlur(BlurStyle.Normal, blur, true);
    moment.bin.push(shade, soft);
    shade.setColor(look.shadow);
    shade.setMaskFilter(soft);
    canvas.drawOval(circle, shade);
  }
  canvas.restore();

  // Breaking open, it bursts (`burstShape`): it strains, gathering in on itself, then its pieces
  // fly out, slowing into place, and its light is blown off its edge as a ring.
  const span = look.openedTo - look.openedFrom;
  const shape = burstShape(span > 0 ? moment.burst : 1);
  const opened = look.openedFrom + span * shape.opened;
  const strain = span > 0 ? shape.strain : 0;
  const ring = span > 0 ? shape.ring : opened > 0 ? 1 : 0;
  canvas.save();
  const gathered = 1 - GATHER * strain;
  canvas.translate(cx, cy);
  canvas.scale(gathered, gathered);
  canvas.translate(-cx, -cy);
  if (opened > 0) {
    // Broken, it turns no more: it stays as it was when it broke, its light held as its pieces'
    // resting images hold it — so handing over to them can't show. At rest, its pieces hover.
    const broken = { ...moment, spin: look.brokeAt ?? moment.spin, breath: 0.5, drift: 0.5 };
    if (look.sprites && shape.opened >= 1)
      drawHovering(canvas, cx, cy, radius * openedScale(1), look, look.sprites, moment);
    else drawOpened(canvas, cx, cy, radius, look, broken, opened);
  } else {
    const planet = Skia.Paint();
    const shader = planetShader(look, moment, cx, cy, radius, -1, 0);
    if (shader) moment.bin.push(shader);
    moment.bin.push(planet);
    planet.setShader(shader);
    // Past its edge too, for the light leaking out late in the plan.
    const reach = radius * RAY_REACH;
    canvas.drawRect(
      Skia.XYWHRect(x - reach, y - reach, size + reach * 2, size + reach * 2),
      planet,
    );
  }
  drawEdgeLight(canvas, cx, cy, radius, look.red, lit, moment.breath, strain, ring, moment.bin);
  canvas.restore();
}
