import { Group, type SkImage } from "@shopify/react-native-skia";
import { useDerivedValue, type SharedValue } from "react-native-reanimated";

import { STAGE_HERO, type StagePlace } from "../logic/stage-track";
import { IdealObject } from "./IdealObject";
import { LOCKED_STRENGTH } from "./TrackObject";

export type StageObjectProps = {
  /** Its station on the board: which place it takes. */
  station: number;
  places: SharedValue<StagePlace[]>;
  width: number;
  /** Its day isn't open yet: muted. */
  locked: boolean;
  /** Its artwork (`useFacultyArt`). */
  image: SkImage | null;
};

/**
 * One sculpture on the stage board: its artwork, the art's own light held
 * still, carried to its place and sized by how near the one in hand it is —
 * the centrepiece whole, neighbours smaller — fading under the masthead,
 * muted while its day is locked.
 */
export function StageObject({ station, places, width, locked, image }: StageObjectProps) {
  const muted = locked ? LOCKED_STRENGTH : 1;
  const transform = useDerivedValue(() => {
    const place = places.value[station]!;
    return [{ translateX: place.x }, { translateY: place.y }, { scale: place.scale }];
  });
  const opacity = useDerivedValue(() => places.value[station]!.presence * muted);
  return (
    <Group transform={transform} opacity={opacity}>
      <IdealObject cx={0} cy={0} diameter={STAGE_HERO * width} image={image} />
    </Group>
  );
}
