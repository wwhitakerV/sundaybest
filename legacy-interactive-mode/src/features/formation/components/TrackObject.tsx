import { Group, type SkImage } from "@shopify/react-native-skia";
import { useDerivedValue, type SharedValue } from "react-native-reanimated";

import { IDEAL_OBJECTS } from "../logic/formation-ideal";
import type { TrackPlace } from "../logic/formation-track";
import { IdealObject } from "./IdealObject";

/** How strongly a locked day's object shows: muted, still there. */
export const LOCKED_STRENGTH = 0.35;

export type TrackObjectProps = {
  /** Its station on the board: which place it rides. */
  station: number;
  /** The object it is (`IDEAL_OBJECTS` index). */
  object: number;
  places: SharedValue<TrackPlace[]>;
  width: number;
  /** Its day isn't open yet: muted. */
  locked: boolean;
  /** Its artwork (`useFacultyArt`). */
  image: SkImage | null;
};

/**
 * One of the board's objects — its faculty's artwork, the art's own light
 * held still — carried along the track; muted while its day is locked.
 * (Its shadow is drawn beneath every object, alive as it moves: `TrackShadow`.)
 */
export function TrackObject({ station, object, places, width, locked, image }: TrackObjectProps) {
  const rest = IDEAL_OBJECTS[object]!;
  const strength = locked ? LOCKED_STRENGTH : 1;
  const transform = useDerivedValue(() => {
    const place = places.value[station]!;
    return [{ translateX: place.dx }, { translateY: place.dy }];
  });
  const presence = useDerivedValue(() => places.value[station]!.presence * strength);
  return (
    <Group transform={transform} opacity={presence}>
      <IdealObject
        cx={rest.x * width}
        cy={rest.y * width}
        diameter={rest.d * width}
        image={image}
      />
    </Group>
  );
}
