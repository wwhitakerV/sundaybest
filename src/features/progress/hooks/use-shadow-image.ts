import type { SkColor, SkImage } from "@shopify/react-native-skia";
import { useEffect, useMemo, useState } from "react";
import { PixelRatio } from "react-native";

import { makeShadowImage } from "../components/make-shadow-image";
import { keptImages } from "../logic/kept-images";
import { retireLater } from "./retire-later";

/**
 * A planet's shadow, blurred once into an image (`makeShadowImage`) for its
 * `size` and `ink` and kept while it's drawn — made again only for another
 * size or tone, the one before let go of once no frame can still be drawing
 * it. None before the planet has a size.
 */
export function useShadowImage(size: number, ink: SkColor): SkImage | null {
  const [kept] = useState(() => keptImages<SkImage>(1, retireLater));
  useEffect(() => () => kept.clear(), [kept]);
  // The colour as its value, so a new array of the same colour makes no new shadow.
  const tone = Array.from(ink, (n) => n.toFixed(3)).join(",");
  return useMemo(() => {
    if (size <= 0) return null;
    const density = PixelRatio.get();
    return kept.get(`${size}|${tone}|${density}`, () =>
      makeShadowImage(size, Float32Array.from(tone.split(",").map(Number)), density),
    );
  }, [kept, size, tone]);
}
