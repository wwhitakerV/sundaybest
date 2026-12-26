import {
  FilterMode,
  MipmapMode,
  Skia,
  TileMode,
  type SkCanvas,
  type SkColor,
  type SkImage,
  type SkRuntimeEffect,
} from "@shopify/react-native-skia";

import { CROSS_AT_REST, crossPose, type CrossEntrance } from "../logic/cross-entrance";

/** Which cross stands at the heart of a broken shell: the drawn, ornate one, or a simple Latin cross. */
export type CrossStyle = "ornate" | "latin";

/** The ornate cross's art (`npm run build:cross`): its size, so it's drawn at its shape. */
const CROSS_ART = { width: 1024, height: 1536 } as const;

/**
 * The ornate cross in the theme's red, as satin: its art's own shading, the
 * mirror's harsh range drawn in, a few crisp highlights kept white — solid
 * red, never chrome. Premultiplied, faded in (`strength`).
 */
const CROSS_SKSL = `
uniform shader art;
uniform float3 tint;
uniform float strength;
half4 main(float2 p) {
  half4 c = art.eval(p);
  float a = float(c.a);
  if (a <= 0.0) return half4(0.0);
  float lum = dot(float3(c.rgb) / a, float3(0.299, 0.587, 0.114));
  float satin = 0.28 + 0.62 * lum;
  float3 colour = tint * (0.55 + 0.9 * satin);
  colour = mix(colour, float3(1.0), smoothstep(0.82, 1.0, lum) * 0.55);
  float alpha = a * strength;
  return half4(half3(min(colour, float3(1.0)) * alpha), half(alpha));
}`;

function compile(): SkRuntimeEffect | null {
  try {
    return Skia.RuntimeEffect.Make(CROSS_SKSL);
  } catch {
    return null;
  }
}
const CROSS = compile();

/** The ornate cross, `height` tall, its middle at (`cx`, `cy`). */
function drawOrnate(
  canvas: SkCanvas,
  cx: number,
  cy: number,
  height: number,
  art: SkImage,
  tint: SkColor,
  strength: number,
  bin: { dispose: () => void }[],
): void {
  "worklet";
  if (!CROSS) return;
  const width = (height * CROSS_ART.width) / CROSS_ART.height;
  const left = cx - width / 2;
  const top = cy - height / 2;
  const place = Skia.Matrix()
    .translate(left, top)
    .scale(width / CROSS_ART.width, height / CROSS_ART.height);
  const paint = Skia.Paint();
  const artShader = art.makeShaderOptions(
    TileMode.Decal,
    TileMode.Decal,
    FilterMode.Linear,
    MipmapMode.Linear,
    place,
  );
  const shader = CROSS.makeShaderWithChildren(
    [tint[0] ?? 1, tint[1] ?? 0, tint[2] ?? 0, strength],
    [artShader],
  );
  bin.push(place, artShader, shader, paint);
  paint.setShader(shader);
  canvas.drawRect(Skia.XYWHRect(left, top, width, height), paint);
}

/**
 * A simple Latin cross, `height` tall, its middle at (`cx`, `cy`): its arms
 * gently flared at their ends, its crossbar a third of the way down, in the
 * theme's red as satin — lit from the upper left, as the planet is.
 */
function drawLatin(
  canvas: SkCanvas,
  cx: number,
  cy: number,
  height: number,
  tint: SkColor,
  strength: number,
  bin: { dispose: () => void }[],
): void {
  "worklet";
  const stem = height * 0.06;
  const flare = height * 0.085;
  const end = height * 0.1;
  const arm = height * 0.32;
  const top = cy - height / 2;
  const bottom = cy + height / 2;
  const bar = top + height * 0.3;
  const corners: [number, number][] = [
    [-flare, top - cy],
    [flare, top - cy],
    [stem, top - cy + end],
    [stem, bar - cy - stem],
    [arm - end, bar - cy - stem],
    [arm, bar - cy - flare],
    [arm, bar - cy + flare],
    [arm - end, bar - cy + stem],
    [stem, bar - cy + stem],
    [stem, bottom - cy - end],
    [flare, bottom - cy],
    [-flare, bottom - cy],
    [-stem, bottom - cy - end],
    [-stem, bar - cy + stem],
    [-arm + end, bar - cy + stem],
    [-arm, bar - cy + flare],
    [-arm, bar - cy - flare],
    [-arm + end, bar - cy - stem],
    [-stem, bar - cy - stem],
    [-stem, top - cy + end],
  ];
  const path = Skia.PathBuilder.Make();
  corners.forEach(([x, y], index) => {
    if (index === 0) path.moveTo(cx + x, cy + y);
    else path.lineTo(cx + x, cy + y);
  });
  path.close();
  const shade = (k: number, white: number) => {
    const c = Float32Array.from(tint);
    for (let i = 0; i < 3; i += 1) c[i] = Math.min(1, (c[i] ?? 0) * k + white);
    c[3] = strength;
    return c;
  };
  const paint = Skia.Paint();
  const satin = Skia.Shader.MakeLinearGradient(
    { x: cx - arm, y: top },
    { x: cx + arm, y: bottom },
    [shade(1.05, 0.22), shade(1, 0), shade(0.62, 0)],
    [0, 0.45, 1],
    TileMode.Clamp,
  );
  const outline = path.detach();
  bin.push(path, outline, satin, paint);
  paint.setShader(satin);
  canvas.drawPath(outline, paint);
}

/** What the cross is drawn from: which one, the ornate one's art, and its red. */
export type CrossLook = { crossStyle: CrossStyle; crossArt: SkImage | null; glow: SkColor };

/**
 * The cross at the heart of the broken shell, `height` tall, its middle at
 * (`cx`, `cy`): the ornate one once its art has loaded, or the simple one —
 * fading in and rising into view as the shell breaks (`entrance`,
 * `crossPose`). What it makes for the frame is put in `bin`, to be freed
 * once it's recorded.
 */
export function drawCross(
  canvas: SkCanvas,
  cx: number,
  cy: number,
  height: number,
  look: CrossLook,
  bin: { dispose: () => void }[],
  entrance?: CrossEntrance,
): void {
  "worklet";
  const { crossStyle: style, crossArt: art, glow: tint } = look;
  const { lift, fade } = crossPose(entrance ?? CROSS_AT_REST, height);
  if (fade <= 0 || (style === "ornate" && !art)) return;
  canvas.save();
  canvas.translate(cx, cy + lift);
  if (style === "ornate" && art) drawOrnate(canvas, 0, 0, height, art, tint, fade, bin);
  else drawLatin(canvas, 0, 0, height, tint, fade, bin);
  canvas.restore();
}
