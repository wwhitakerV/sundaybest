import {
  BlendMode,
  PaintStyle,
  Skia,
  StrokeCap,
  StrokeJoin,
  type SkImage,
} from "@shopify/react-native-skia";

import type { SculpturePart, SculptureStep } from "@/entities/sculpture";
import { partMarks, reliefLayout, type ReliefMark } from "../logic/relief-marks";

/**
 * The relief's width: the sphere's surface laid flat, longitude across and
 * latitude down (half as tall), at about the screen's own detail where the
 * planet's largest. It wraps across its width. A small planet needs far less.
 */
export const RELIEF_WIDTH = { full: 2048, small: 512 } as const;

/**
 * The turns a part might be drawn at, so it wraps cleanly round the sphere:
 * each part starts within one turn, and is drawn at whichever of these it
 * reaches the relief from.
 */
const TURNS = [-1, 0, 1];

/**
 * Where each step's part is drawn on the relief: its channel (red, green or
 * blue) and the share of its height drawn there, which the planet's shader
 * scales back up. The relief is an 8-bit image, so each channel holds
 * heights up to 1 and cuts anything higher flat — and a formation cut flat
 * loses its shape, seeming to shrink back as later ones pile on. Shared out
 * over three channels, each drawn low enough that a finished plan — every
 * step done on every day, where it overlaps itself most — stays under that
 * ceiling, so every formation keeps the shape it grew with to the end
 * (measured: `relief-headroom.test.ts`). The body on its own; the crest and
 * folds; the fine marks.
 */
export const RELIEF_CHANNELS: Record<SculptureStep, { channel: 0 | 1 | 2; gain: number }> = {
  read: { channel: 0, gain: 0.33 },
  scripture: { channel: 1, gain: 0.19 },
  pray: { channel: 1, gain: 0.19 },
  reflect: { channel: 2, gain: 0.2 },
  quickCheck: { channel: 2, gain: 0.2 },
};

/** Each channel's height scaled back up, as the shader reads it: one over its gain. */
export const RELIEF_UNSCALE = [0, 1, 2].map(
  (channel) =>
    1 / (Object.values(RELIEF_CHANNELS).find((entry) => entry.channel === channel)?.gain ?? 1),
);

/** A mark's paint: crisp, raised by its `alpha` in the step's own channel, heights adding up. */
function paintFor(step: SculptureStep, mark: ReliefMark, strength: number) {
  const { channel, gain } = RELIEF_CHANNELS[step];
  const paint = Skia.Paint();
  paint.setAntiAlias(true);
  if (mark.kind === "stroke") {
    paint.setStyle(PaintStyle.Stroke);
    paint.setStrokeWidth(mark.width);
    paint.setStrokeCap(StrokeCap.Round);
    paint.setStrokeJoin(StrokeJoin.Miter);
  } else {
    paint.setStyle(PaintStyle.Fill);
  }
  paint.setColor(
    Float32Array.of(channel === 0 ? 1 : 0, channel === 1 ? 1 : 0, channel === 2 ? 1 : 0, 1),
  );
  paint.setAlphaf(Math.min(1, Math.max(0, mark.alpha * gain * strength)));
  paint.setBlendMode(BlendMode.Plus);
  return paint;
}

function pathOf(mark: ReliefMark) {
  const builder = Skia.PathBuilder.Make();
  mark.points.forEach((point, index) => {
    if (index === 0) builder.moveTo(point.x, point.y);
    else builder.lineTo(point.x, point.y);
  });
  if (mark.closed) builder.close();
  return builder.detach();
}

/** How far a mark reaches either way across the relief, in pixels. */
function spanOf(marks: readonly ReliefMark[]): { left: number; right: number } {
  let left = Infinity;
  let right = -Infinity;
  for (const mark of marks) {
    for (const point of mark.points) {
      left = Math.min(left, point.x - mark.width);
      right = Math.max(right, point.x + mark.width);
    }
  }
  return { left, right };
}

/**
 * The sculpture's relief: every grown part's crisp marks drawn as height — white on black,
 * adding up where they meet — on the sphere's surface laid flat, read by the
 * planet's shader as the surface's shape. Made once when the parts change,
 * never as it turns.
 */
export function makeRelief(
  parts: readonly SculpturePart[],
  width: number = RELIEF_WIDTH.full,
  /** How strongly its marks are drawn (`reliefStrength`): the shader scales them back up. */
  strength = 1,
): SkImage | null {
  const layout = reliefLayout(width);
  const surface = Skia.Surface.Make(layout.width, layout.height);
  if (!surface) return null;
  const canvas = surface.getCanvas();
  canvas.clear(Skia.Color("black"));
  for (const part of parts) {
    const marks = partMarks(part, layout);
    const { left, right } = spanOf(marks);
    for (const turn of TURNS) {
      const shift = turn * layout.width;
      // Only where it lands on the relief: hundreds of parts, each drawn once or twice.
      if (right + shift < 0 || left + shift > layout.width) continue;
      canvas.save();
      canvas.translate(shift, 0);
      for (const mark of marks) canvas.drawPath(pathOf(mark), paintFor(part.step, mark, strength));
      canvas.restore();
    }
  }
  surface.flush();
  const image = surface.makeImageSnapshot();
  // The image keeps its own pixels: the surface it was drawn on can go at once.
  surface.dispose();
  return image;
}
