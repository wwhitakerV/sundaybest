import { Skia, type SkImage } from "@shopify/react-native-skia";
import { useMemo } from "react";

import { useTheme } from "@/theme";
import CRACK_PLATES from "../data/crack-plates.json";
import { PLANET_SHADOW, type PlanetLook } from "../components/draw-planet";
import type { PlanObjectProps } from "../components/plan-object-props";
import { SURFACE } from "../components/planet-light";
import { bandUniforms, type Vector } from "../logic/band-frame";
import { CRACK_ATLAS } from "../logic/crack-atlas";
import { planetSurface } from "../logic/planet-surface";
import type { useMist } from "./use-mist";
import type { useSculptureInscription } from "./use-sculpture-inscription";
import type { useSculptureRelief } from "./use-sculpture-relief";
import { useShadowImage } from "./use-shadow-image";
import type { SharedImage } from "./use-shared-image";

type CrackTurn = NonNullable<PlanObjectProps["crackTurn"]>;

/**
 * Everything a planet's frames are drawn from that doesn't change as it
 * turns (`PlanetLook`), its broken shell's rest left to `useOpenShell`: null
 * until its images, sculpture, inscription and mist are all made.
 */
export function usePlanetBase(input: {
  map: SharedImage | null;
  relief: ReturnType<typeof useSculptureRelief>;
  text: ReturnType<typeof useSculptureInscription>;
  cracks: SharedImage | null;
  mist: ReturnType<typeof useMist>;
  whiteness: number;
  reliefDepth: number;
  textDepth: number;
  bandAxis: Vector;
  crackTurn: CrackTurn;
  cracked: number;
  crackedFrom: number | undefined;
  opened: number;
  openedFrom: number | undefined;
  crossStyle: NonNullable<PlanObjectProps["crossStyle"]>;
  crossArt: SkImage | null;
  spread: number;
  /** How large it's drawn: its shadow is blurred once at this size. */
  size: number;
}): PlanetLook | null {
  const { colors } = useTheme();
  const shadow = useMemo(() => {
    const ink = Float32Array.from(Skia.Color(colors.text));
    ink[3] = PLANET_SHADOW.opacity;
    return ink;
  }, [colors.text]);
  const shadowImage = useShadowImage(input.size, shadow);
  const { map, relief, text, cracks, mist, whiteness, reliefDepth, textDepth, bandAxis } = input;
  const { crackTurn, cracked, crackedFrom, opened, openedFrom, crossStyle, crossArt, spread } =
    input;
  return useMemo((): PlanetLook | null => {
    if (!map || !relief || !text || !cracks || !mist) return null;
    return {
      map: map.shader,
      mapWidth: map.width,
      mapHeight: map.height,
      red: Skia.Color(colors.accent),
      shadow,
      shadowImage,
      surface: planetSurface(whiteness),
      reliefFrom: relief.from,
      reliefTo: relief.to,
      reliefWidth: relief.width,
      reliefHeight: relief.height,
      reliefDepth,
      reliefUnscale: relief.unscale,
      textFrom: text.from,
      textTo: text.to,
      textWidth: text.width,
      textHeight: text.height,
      textDepth,
      ...bandUniforms(bandAxis, SURFACE.tilt),
      textSpan: text.span,
      bandHalf: text.bandHalf,
      cracks: cracks.shader,
      crackWidth: CRACK_ATLAS.width,
      crackHeight: CRACK_ATLAS.mapHeight,
      crackAround: crackTurn.around,
      crackMirror: crackTurn.mirror,
      crackFlip: crackTurn.flip,
      crackFrom: crackedFrom ?? cracked,
      crackTo: cracked,
      glow: Skia.Color(colors.accent),
      crossStyle,
      crossArt,
      mistImage: mist.image,
      mist: mist.shader,
      plates: CRACK_PLATES,
      openedFrom: openedFrom ?? opened,
      openedTo: opened,
      brokeAt: null,
      restsAt: null,
      pushes: [],
      spread,
      sprites: null,
    };
  }, [
    map,
    relief,
    text,
    cracks,
    mist,
    colors,
    shadow,
    shadowImage,
    whiteness,
    reliefDepth,
    textDepth,
    bandAxis,
    crackTurn,
    cracked,
    crackedFrom,
    opened,
    openedFrom,
    crossStyle,
    crossArt,
    spread,
  ]);
}
