import {
  BlendMode,
  Skia,
  type SkCanvas,
  type SkColor,
  type SkImage,
  type SkRuntimeEffect,
  type SkShader,
} from "@shopify/react-native-skia";

import type { MistSmoke } from "../logic/mist-smoke";
import { MIST_SIZE, MIST_SKSL } from "./mist";
import { drawSmokingMist } from "./mist-smoke-effect";

/**
 * The light within the broken shell: not a smooth disc but a cloud — wide,
 * uneven and misty, as a nebula is (`MIST_SKSL`), its own lumps for each plan
 * (`seed`). Premultiplied, so it lays over the page as light; its alpha is
 * how thick the mist is, which each piece reads for the mist in front of it.
 */
const NEBULA_SKSL = `
uniform float2 centre;
uniform float reach;
uniform float3 tint;
uniform float seed;
${MIST_SKSL}
half4 main(float2 p) {
  float a = clamp(mistDensity((p - centre) / reach, seed), 0.0, 1.0);
  return half4(half3(tint * a), half(a));
}`;

function compile(): SkRuntimeEffect | null {
  try {
    return Skia.RuntimeEffect.Make(NEBULA_SKSL);
  } catch {
    return null;
  }
}
const NEBULA = compile();

/**
 * A plan's mist, drawn once into an image `MIST_SIZE` square — its middle the
 * image's, reaching a third of the way to each edge — in `tint`. Made when the
 * plan's mist changes, never as the planet turns; null when there's nothing to
 * draw it on.
 */
export function makeMist(tint: SkColor, seed: number): SkImage | null {
  const surface = Skia.Surface.Make(MIST_SIZE, MIST_SIZE);
  if (!NEBULA || !surface) return null;
  const paint = Skia.Paint();
  const half = MIST_SIZE / 2;
  paint.setShader(
    NEBULA.makeShader([half, half, MIST_SIZE / 3, tint[0] ?? 1, tint[1] ?? 0, tint[2] ?? 0, seed]),
  );
  const canvas = surface.getCanvas();
  canvas.clear(Skia.Color("transparent"));
  canvas.drawRect(Skia.XYWHRect(0, 0, MIST_SIZE, MIST_SIZE), paint);
  surface.flush();
  const image = surface.makeImageSnapshot();
  surface.dispose();
  return image;
}

/**
 * The mist drawn round (`cx`, `cy`), `reach` from its middle to its edge's
 * reach, as strong as the shell has opened (`strength`, 0–1): its still
 * image — or, as far as it's come alive (`live.smoke`'s `blend`), that same
 * image moving like smoke (`drawSmokingMist`, from its shader), the one
 * fading into the other.
 */
export function drawMist(
  canvas: SkCanvas,
  cx: number,
  cy: number,
  reach: number,
  image: SkImage,
  strength: number,
  bin: { dispose: () => void }[],
  live?: { smoke: MistSmoke; shader: SkShader },
): void {
  "worklet";
  if (strength <= 0) return;
  const blend = live ? Math.min(1, Math.max(0, live.smoke.blend)) : 0;
  if (live && blend > 0) {
    drawSmokingMist(canvas, { cx, cy, reach }, live.shader, live.smoke, strength * blend, bin);
  }
  if (blend >= 1) return;
  const paint = Skia.Paint();
  bin.push(paint);
  paint.setAlphaf(Math.min(1, strength) * (1 - blend));
  paint.setBlendMode(BlendMode.SrcOver);
  const across = reach * 3;
  canvas.drawImageRect(
    image,
    Skia.XYWHRect(0, 0, MIST_SIZE, MIST_SIZE),
    Skia.XYWHRect(cx - across / 2, cy - across / 2, across, across),
    paint,
  );
}
