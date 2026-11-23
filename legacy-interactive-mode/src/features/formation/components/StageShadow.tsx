import { useMemo } from "react";
import type { SkImage } from "@shopify/react-native-skia";
import { useDerivedValue, type SharedValue } from "react-native-reanimated";

import { IDEAL_OBJECTS } from "../logic/formation-ideal";
import { lampLight } from "../logic/formation-light";
import { shadowAt } from "../logic/formation-shadow";
import { STAGE_HERO, type StagePlace } from "../logic/stage-track";
import { withAlpha } from "./ideal-paint";
import { shadowTransform } from "./shadow-shape";
import { ShadowCopy } from "./ShadowCopy";
import { TINTS } from "./shadow-tints";
import { LOCKED_STRENGTH } from "./TrackObject";

type PartName = "cast" | "contact";

type SoftCopyProps = Omit<StageShadowProps, "image" | "locked"> & {
  part: PartName;
  image: SkImage;
  muted: number;
};

/** One part of a sculpture's shadow on the stage — cast or contact — sized and lit as its place is. */
function SoftCopy({ station, object, part, places, width, image, muted }: SoftCopyProps) {
  const finish = IDEAL_OBJECTS[object]!.finish;
  const tint = useMemo(() => withAlpha(TINTS[finish], 1), [finish]);
  const now = useDerivedValue(() => {
    const place = places.value[station]!;
    // The one in hand floats highest; a neighbour sits lower, as v1's lower stations do.
    const u = Math.min(5, Math.abs(place.off) * 2);
    const share = (STAGE_HERO * place.scale) / 2;
    const fit = shadowAt(u, share, lampLight(place.x / width, place.y / width, u));
    return { place, r: share * width, angle: fit.angle, it: fit[part] };
  });
  const transform = useDerivedValue(() =>
    shadowTransform(now.value.place.x, now.value.place.y, now.value.r, now.value.angle, now.value.it),
  );
  const blur = useDerivedValue(() => now.value.it.blur * now.value.r);
  const strength = useDerivedValue(
    () => now.value.it.a * now.value.place.presence * now.value.place.prominence * muted,
  );
  return (
    <ShadowCopy image={image} transform={transform} blur={blur} tint={tint} strength={strength} />
  );
}

export type StageShadowProps = {
  station: number;
  /** The object it is (`IDEAL_OBJECTS` index). */
  object: number;
  places: SharedValue<StagePlace[]>;
  width: number;
  locked: boolean;
  /** Its artwork, whose outline it throws; nothing until it's ready. */
  image: SkImage | null;
};

/**
 * A sculpture's shadow on the stage: strongest under the centrepiece,
 * softer as a neighbour recedes, in the lamp's light where it is, fading as
 * the sculpture does.
 */
export function StageShadow({ image, locked, ...props }: StageShadowProps) {
  if (!image) return null;
  const muted = locked ? LOCKED_STRENGTH : 1;
  return (
    <>
      <SoftCopy part="cast" image={image} muted={muted} {...props} />
      <SoftCopy part="contact" image={image} muted={muted} {...props} />
    </>
  );
}
