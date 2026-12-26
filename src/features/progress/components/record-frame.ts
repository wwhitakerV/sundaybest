import { Skia, type SkCanvas, type SkPicture } from "@shopify/react-native-skia";

/** Something made for one frame that holds memory outside JavaScript: a shader, a paint. */
export type Disposable = { dispose: () => void };

/**
 * One frame recorded as a picture, `across` square: drawn by `draw`, which
 * puts what it makes for the frame alone in the bin it's given — freed once
 * the frame's recorded (the picture holds its own), never left to the
 * garbage collector, which can't see how much they hold.
 */
export function recordFrame(
  across: number,
  draw: (canvas: SkCanvas, bin: Disposable[]) => void,
): SkPicture {
  "worklet";
  const recorder = Skia.PictureRecorder();
  const canvas = recorder.beginRecording(Skia.XYWHRect(0, 0, across, across));
  const bin: Disposable[] = [];
  draw(canvas, bin);
  const recorded = recorder.finishRecordingAsPicture();
  bin.forEach((made) => made.dispose());
  recorder.dispose();
  return recorded;
}
