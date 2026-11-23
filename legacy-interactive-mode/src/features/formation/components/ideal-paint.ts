import { Skia } from "@shopify/react-native-skia";

/** `colour` at `alpha` of its strength: a Skia colour, so the theme's tokens take any opacity. */
export function withAlpha(colour: string, alpha: number): Float32Array {
  const c = Skia.Color(colour);
  return Float32Array.of(c[0] ?? 0, c[1] ?? 0, c[2] ?? 0, (c[3] ?? 1) * alpha);
}
