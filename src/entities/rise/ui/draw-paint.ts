import { Skia } from "@shopify/react-native-skia";

/** A paint in `color` at `opacity`, smoothed: what the board draws its parts with. */
export function paintOf(color: string, opacity = 1) {
  "worklet";
  const paint = Skia.Paint();
  paint.setAntiAlias(true);
  paint.setColor(Skia.Color(color));
  paint.setAlphaf(opacity);
  return paint;
}
