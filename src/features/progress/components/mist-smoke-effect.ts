import { Skia, type SkCanvas, type SkShader } from "@shopify/react-native-skia";

import { motion } from "@/theme";
import type { MistSmoke } from "../logic/mist-smoke";
import { MIST_SIZE } from "./mist";
import type { Disposable } from "./record-frame";

/**
 * The plan's still mist image (`mist`, as the planet always draws it) moving
 * like smoke where it is: every part of it read from a little way off, by a
 * slow current that differs from place to place and changes as it goes — so
 * each part drifts and billows its own way — as far as it's stirred
 * (`stir`); spreading out from the middle and thinning as it loosens
 * (`loosen`). Unstirred and unloosened, it's the still image exactly.
 */
const SMOKE_SKSL = `
uniform shader mist;
uniform float2 centre;
uniform float reach;
uniform float size;
uniform float t;
uniform float stir;
uniform float loosen;
uniform float strength;
uniform float drift;
uniform float pace;

float hash(float2 p) {
  return fract(sin(dot(p, float2(127.1, 311.7))) * 43758.5453);
}
float noise(float2 p) {
  float2 i = floor(p);
  float2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + float2(1.0, 0.0)), f.x),
             mix(hash(i + float2(0.0, 1.0)), hash(i + float2(1.0, 1.0)), f.x), f.y);
}
float current(float2 p) {
  return 0.65 * noise(p) + 0.35 * noise(p * 2.03 + float2(4.1, 7.3));
}

half4 main(float2 p) {
  float2 q = (p - centre) / reach;
  float s = t * pace;
  float2 near = float2(current(q * 1.4 + float2(0.0, s * 0.12)),
                       current(q * 1.4 + float2(5.3 - s * 0.1, 2.1))) - 0.5;
  float2 wide = float2(current(q * 0.7 + float2(s * 0.05, 9.0)),
                       current(q * 0.7 + float2(1.7, -s * 0.06))) - 0.5;
  float2 from = (q + (near * 0.42 + wide * 0.58) * drift * stir) / (1.0 + loosen);
  half4 m = mist.eval(float2(size * 0.5) + from * (size / 3.0));
  return m * half(strength / (1.0 + loosen));
}`;

function compile() {
  try {
    return Skia.RuntimeEffect.Make(SMOKE_SKSL);
  } catch {
    return null;
  }
}
const SMOKE = compile();

const { drift, pace } = motion.film.mist;

/** How much further than the still mist the moving one is drawn: room for its drift and its loosened edge. */
const MARGIN = 1.4;

/**
 * The mist moving like smoke (`smoke`), round (`cx`, `cy`), `reach` from its
 * middle to its edge's reach, as strong as `strength` (0–1): its still image
 * (`mist`, a shader of it) read as the current carries it. Worklet.
 */
export function drawSmokingMist(
  canvas: SkCanvas,
  centre: { cx: number; cy: number; reach: number },
  mist: SkShader,
  smoke: MistSmoke,
  strength: number,
  bin: Disposable[],
): void {
  "worklet";
  if (!SMOKE || strength <= 0) return;
  const { cx, cy, reach } = centre;
  const shader = SMOKE.makeShaderWithChildren(
    [cx, cy, reach, MIST_SIZE, smoke.seconds, smoke.stir, smoke.loosen, strength, drift, pace],
    [mist],
  );
  const paint = Skia.Paint();
  paint.setShader(shader);
  bin.push(shader, paint);
  const across = reach * 3 * (1 + smoke.loosen) * MARGIN;
  canvas.drawRect(Skia.XYWHRect(cx - across / 2, cy - across / 2, across, across), paint);
}
