import type { SkColor, SkImage, SkShader } from "@shopify/react-native-skia";
import { FilterMode, MipmapMode, TileMode } from "@shopify/react-native-skia";
import { useEffect, useMemo, useState } from "react";

import { makeMist } from "../components/nebula-effect";
import { keptImages } from "../logic/kept-images";
import { retireLater } from "./retire-later";
import { mistSeed } from "../components/mist";

/** Mists kept per planet: the one shown, and the one before while the planet moves on to it. */
const KEPT = 2;

type KeptMist = { image: SkImage; shader: SkShader; dispose: () => void };

/**
 * A plan's mist, drawn once into an image (`makeMist`) — never as the planet
 * turns — as the image the planet draws behind its pieces and the shader each
 * piece reads for the mist in front of it. Its own lumps for the plan (by how
 * its cracks are turned, `crackAround`), in `tint`.
 */
export function useMist(
  crackAround: number,
  tint: SkColor,
): { image: SkImage; shader: SkShader } | null {
  const [kept] = useState(() => keptImages<KeptMist>(KEPT, retireLater));
  useEffect(() => () => kept.clear(), [kept]);
  // The colour as its value, so a new array of the same colour makes no new mist.
  const tone = Array.from(tint, (n) => n.toFixed(3)).join(",");
  return useMemo(
    () =>
      kept.get(`${crackAround}|${tone}`, () => {
        const image = makeMist(
          Float32Array.from(tone.split(",").map(Number)),
          mistSeed(crackAround),
        );
        if (!image) return null;
        const shader = image.makeShaderOptions(
          TileMode.Decal,
          TileMode.Decal,
          FilterMode.Linear,
          MipmapMode.None,
        );
        return {
          image,
          shader,
          dispose: () => {
            shader.dispose();
            image.dispose();
          },
        };
      }),
    [kept, crackAround, tone],
  );
}
