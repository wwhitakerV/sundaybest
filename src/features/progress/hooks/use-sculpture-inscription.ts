import { useFont, type SkShader, type SkTypeface } from "@shopify/react-native-skia";
import { useMemo } from "react";

import PLEX_MONO from "../../../../assets/fonts/IBMPlexMono-Medium.ttf";
import { INSCRIPTION_WIDTH, advanceOf, makeInscription } from "../components/draw-inscription";
import { inscriptionGeometry } from "../logic/inscription-geometry";
import { useKeptShaders } from "./use-kept-shaders";

/** A blank inscription's width: nothing on it, so the least that's still an image. */
const BARE_WIDTH = 16;
/** Letters to a line and lines to a band, before there are any words to count them from. */
const LETTERS = 150;
const LINES = 3;
const NONE: readonly (readonly string[])[] = [];

export type SculptureInscription = {
  from: SkShader;
  to: SkShader;
  width: number;
  height: number;
  /** The latitudes its image covers round the bands' axis (±, radians), and how far a band reaches either side of its middle. */
  span: number;
  bandHalf: number;
};

/** The same words always cut the same inscription: a stage's is the next one's to grow from. */
function keyOf(
  words: readonly (readonly string[])[],
  width: number,
  typeface: SkTypeface | null,
): string {
  return `${width}|${typeface ? "set" : "blank"}|${words.flat().join("\n")}`;
}

/**
 * A sculpture's inscription, made only when its words change — never as it
 * turns: the words so far (`bands`), and before the newest step's
 * (`inscribedFrom`), which they grow in from with the formations. Blank
 * until the face it's set in has loaded.
 */
export function useSculptureInscription(input: {
  bands: readonly (readonly string[])[] | undefined;
  inscribedFrom: readonly (readonly string[])[] | undefined;
  small: boolean;
}): SculptureInscription | null {
  const { bands = NONE, inscribedFrom, small } = input;
  const font = useFont(PLEX_MONO, 12);
  const typeface = font?.getTypeface() ?? null;
  const inked = bands.some((band) => band.some((line) => line.trim().length > 0));
  const width =
    !typeface || (!inked && !inscribedFrom)
      ? BARE_WIDTH
      : small
        ? INSCRIPTION_WIDTH.small
        : INSCRIPTION_WIDTH.full;
  const shaderOf = useKeptShaders();
  const to = useMemo(
    () => shaderOf(keyOf(bands, width, typeface), () => makeInscription(bands, width, typeface)),
    [shaderOf, bands, width, typeface],
  );
  const from = useMemo(
    () =>
      inscribedFrom
        ? shaderOf(keyOf(inscribedFrom, width, typeface), () =>
            makeInscription(inscribedFrom, width, typeface),
          )
        : to,
    [shaderOf, inscribedFrom, to, width, typeface],
  );
  const geometry = inscriptionGeometry({
    width,
    letters: bands[0]?.[0]?.length ?? LETTERS,
    lines: bands[0]?.length ?? LINES,
    advance: typeface ? advanceOf(typeface) : 0.6,
  });
  if (!to || !from) return null;
  return {
    from,
    to,
    width,
    height: geometry.height,
    span: geometry.span,
    bandHalf: geometry.bandHalf,
  };
}
