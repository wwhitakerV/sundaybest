import {
  FilterMode,
  MipmapMode,
  TileMode,
  type SkImage,
  type SkShader,
} from "@shopify/react-native-skia";
import { useCallback, useEffect, useState } from "react";

import { keptImages } from "../logic/kept-images";
import { retireLater } from "./retire-later";

/**
 * How many made images each planet keeps: the one on screen, the one it's
 * growing from, and one more — so neither of those is ever let go of while
 * it's still being drawn.
 */
const KEPT = 3;

type KeptShader = { shader: SkShader; dispose: () => void };

/**
 * A planet's made images, each wrapped round the sphere as a shader: made
 * once per key, the least lately used let go of past a few, and all of them
 * when the planet goes (`keptImages`).
 */
export function useKeptShaders() {
  const [kept] = useState(() => keptImages<KeptShader>(KEPT, retireLater));
  useEffect(() => () => kept.clear(), [kept]);
  return useCallback(
    (key: string, make: () => SkImage | null): SkShader | null =>
      kept.get(key, () => {
        const image = make();
        if (!image) return null;
        const shader = image.makeShaderOptions(
          TileMode.Repeat,
          TileMode.Clamp,
          FilterMode.Linear,
          MipmapMode.None,
        );
        return {
          shader,
          dispose: () => {
            shader.dispose();
            image.dispose();
          },
        };
      })?.shader ?? null,
    [kept],
  );
}
