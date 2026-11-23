import { useMemo } from "react";
import { Canvas } from "@shopify/react-native-skia";
import { useDerivedValue, type SharedValue } from "react-native-reanimated";

import { FORMATION_PAPER } from "@/theme";
import { artOf, useFacultyArt } from "../hooks/use-faculty-art";
import type { BoardStation } from "../logic/board-stations";
import { IDEAL_OBJECTS } from "../logic/formation-ideal";
import { stagePlacesAt, type StageArea } from "../logic/stage-track";
import { withAlpha } from "./ideal-paint";
import { StageLines } from "./StageLines";
import { StageObject } from "./StageObject";
import { StageShadow } from "./StageShadow";

/** How many stations above and below the one in hand have their sculptures drawn. */
const DRAWN = { above: 2, below: 3 };

export type StageCanvasProps = {
  width: number;
  height: number;
  /** The stage under the masthead, on the canvas. */
  area: StageArea;
  stations: readonly BoardStation[];
  shown: SharedValue<number>;
  near: number;
  testID?: string;
};

/**
 * The stage board's drawing, in one canvas: the pencil line through the
 * stations, then each sculpture's shadow, then the sculptures — the
 * centrepiece whole and lit, its neighbours smaller.
 */
export function StageCanvas({ width, height, area, stations, shown, near, testID }: StageCanvasProps) {
  const art = useFacultyArt();
  const objects = useMemo(() => stations.map((station) => station.object), [stations]);
  const places = useDerivedValue(() => stagePlacesAt(shown.value, width, area, objects));
  const pencil = useMemo(() => withAlpha(FORMATION_PAPER.graphite, 1), []);
  const drawn = stations.flatMap((station, i) =>
    station.object >= 0 && i >= near - DRAWN.above && i <= near + DRAWN.below
      ? [{ station, i, image: artOf(art, IDEAL_OBJECTS[station.object]!.id) }]
      : [],
  );
  return (
    <Canvas testID={testID} style={{ width, height }} pointerEvents="none">
      <StageLines width={width} area={area} objects={objects} shown={shown} colour={pencil} />
      {drawn.map(({ station, i, image }) => (
        <StageShadow
          key={`shadow-${station.key}`}
          station={i}
          object={station.object}
          locked={station.locked}
          places={places}
          width={width}
          image={image}
        />
      ))}
      {drawn.map(({ station, i, image }) => (
        <StageObject
          key={station.key}
          station={i}
          locked={station.locked}
          places={places}
          width={width}
          image={image}
        />
      ))}
    </Canvas>
  );
}
