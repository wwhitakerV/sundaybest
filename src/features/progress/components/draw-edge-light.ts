import {
  BlurStyle,
  ClipOp,
  Skia,
  StrokeCap,
  TileMode,
  PaintStyle,
  type SkCanvas,
  type SkColor,
} from "@shopify/react-native-skia";

/** What a frame makes, to be freed once it's recorded: never left to the garbage collector. */
type Bin = { dispose: () => void }[];

/**
 * The red light round its edge: its fine line; its glow, and the glow it
 * casts on the surface inside the edge; how quickly it rises at the top and
 * how far its end fades (of the circle); how much the glow breathes.
 */
const LIGHT = {
  line: 1.6,
  glow: 7,
  glowBlur: 6,
  spill: 18,
  spillBlur: 14,
  rise: 0.012,
  fade: 0.06,
  breathe: 0.18,
};
/** How far out the light's ring is blown as the shell bursts, against the radius; and how much brighter it burns as the shell strains. */
export const RING_REACH = 0.4;
const STRAIN_GLOW = 1.2;
/** Room past the ring's reach for its glow, in points. */
export const RING_ROOM = LIGHT.glowBlur * 2 + LIGHT.glow;

function arcPaint(
  red: SkColor,
  cx: number,
  cy: number,
  lit: number,
  width: number,
  alpha: number,
  bin: Bin,
  blur = 0,
) {
  "worklet";
  const gone = Float32Array.from(red);
  gone[3] = 0;
  const rise = Math.min(LIGHT.rise, lit / 4);
  const fadeFrom = Math.max(rise, lit - LIGHT.fade);
  const whole = lit >= 1;
  const paint = Skia.Paint();
  bin.push(paint);
  paint.setStyle(PaintStyle.Stroke);
  paint.setStrokeWidth(width);
  paint.setStrokeCap(StrokeCap.Round);
  paint.setAlphaf(Math.min(1, alpha));
  if (blur > 0) {
    const soft = Skia.MaskFilter.MakeBlur(BlurStyle.Normal, blur, true);
    bin.push(soft);
    paint.setMaskFilter(soft);
  }
  // A sweep starts at 3 o'clock: turned a quarter back, it starts at the top, with the light.
  const turn = Skia.Matrix()
    .translate(cx, cy)
    .rotate(-Math.PI / 2)
    .translate(-cx, -cy);
  const sweep = Skia.Shader.MakeSweepGradient(
    cx,
    cy,
    whole ? [red, red] : [gone, red, red, gone, gone],
    whole ? [0, 1] : [0, rise, fadeFrom, lit, 1],
    TileMode.Clamp,
    turn,
  );
  bin.push(turn, sweep);
  paint.setShader(sweep);
  return paint;
}

/**
 * The red light round the planet's edge, round (`cx`, `cy`) at `radius`, as
 * far as `lit` (0–1), its glow breathing (`breath`): burning brighter and
 * wider as the shell strains to hold it (`strain`, 0–1), then, as it bursts,
 * blown out as a ring (`ring`, 0–1) — wider, thinner and fainter until it's
 * gone, the shell no longer able to contain it.
 */
export function drawEdgeLight(
  canvas: SkCanvas,
  cx: number,
  cy: number,
  radius: number,
  red: SkColor,
  lit: number,
  breath: number,
  strain: number,
  ring: number,
  bin: Bin,
): void {
  "worklet";
  const share = Math.min(1, Math.max(0, lit));
  const left = 1 - ring;
  if (share <= 0 || left <= 0) return;
  const blown = 1 - left * left;
  const r = radius * (1 + RING_REACH * blown) - 0.5;
  const circle = Skia.XYWHRect(cx - r, cy - r, r * 2, r * 2);
  const arcBuilder = Skia.PathBuilder.Make();
  const arc = arcBuilder.addArc(circle, -90, 360 * share).detach();
  bin.push(arcBuilder, arc);
  const burn = 1 + STRAIN_GLOW * strain;
  const fade = left * Math.sqrt(left);
  // The light it casts on the surface, just inside the edge: only while it's on the edge.
  if (ring <= 0) {
    canvas.save();
    const edgeBuilder = Skia.PathBuilder.Make();
    const edge = edgeBuilder.addOval(circle).detach();
    bin.push(edgeBuilder, edge);
    canvas.clipPath(edge, ClipOp.Intersect, true);
    const spillAlpha = (0.07 + LIGHT.breathe * 0.25 * breath) * burn;
    canvas.drawPath(
      arc,
      arcPaint(red, cx, cy, share, LIGHT.spill, spillAlpha, bin, LIGHT.spillBlur),
    );
    canvas.restore();
  }
  const glowAlpha = (0.32 + LIGHT.breathe * 0.6 * breath) * burn * fade;
  canvas.drawPath(
    arc,
    arcPaint(red, cx, cy, share, LIGHT.glow * burn, glowAlpha, bin, LIGHT.glowBlur * burn),
  );
  canvas.drawPath(
    arc,
    arcPaint(red, cx, cy, share, LIGHT.line * burn * (0.35 + 0.65 * left), fade, bin),
  );
}
