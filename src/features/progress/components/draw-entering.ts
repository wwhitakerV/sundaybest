import { Skia, type SkCanvas } from "@shopify/react-native-skia";

/**
 * Draws what `draw` draws as it comes in (`openEntrance`): faded to `opacity`
 * and scaled by `scale` round (`cx`, `cy`) — nothing at all before it starts,
 * and simply drawn once it's in. Its layer's paint goes in the frame's `bin`.
 */
export function drawEntering(
  canvas: SkCanvas,
  centre: { cx: number; cy: number },
  entering: { opacity: number; scale: number },
  bin: { dispose: () => void }[],
  draw: () => void,
): void {
  "worklet";
  const { opacity, scale } = entering;
  if (opacity <= 0) return;
  if (opacity >= 1 && scale === 1) return draw();
  const layer = Skia.Paint();
  layer.setAlphaf(opacity);
  bin.push(layer);
  canvas.saveLayer(layer);
  canvas.translate(centre.cx, centre.cy);
  canvas.scale(scale, scale);
  canvas.translate(-centre.cx, -centre.cy);
  draw();
  canvas.restore();
}
