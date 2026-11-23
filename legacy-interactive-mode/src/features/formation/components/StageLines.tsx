import { useMemo } from "react";
import { Group, Path, Skia } from "@shopify/react-native-skia";
import { useDerivedValue, type SharedValue } from "react-native-reanimated";

import { stageLinePoints, stageLineShift, type StageArea } from "../logic/stage-track";
import { addSmooth } from "./track-path";

/**
 * The pencil's two passes: a first line through every station, then a
 * finer, lighter one laid just off it, as a hand goes over a line again —
 * drawn, never ruled.
 */
const PASSES = [
  { width: 0.8, opacity: 0.55, drift: 0 },
  { width: 0.5, opacity: 0.3, drift: 0.9 },
] as const;

type Point = { x: number; y: number };

export type StageLinesProps = {
  width: number;
  /** The stage under the masthead, on the canvas. */
  area: StageArea;
  /** Every station, top to bottom: its `IDEAL_OBJECTS` index, or -1 for a day's own. */
  objects: readonly number[];
  shown: SharedValue<number>;
  /** The pencil's colour (`withAlpha`). */
  colour: Float32Array;
};

/**
 * The fine pencil line the sculptures sit on: through every station, object
 * to object — a day's own station on its way — so the way on is always
 * drawn. It's built once, on the JS thread, and only slid as the board
 * moves: stations keep their spacing, so its shape never changes. The
 * sculptures are laid over it.
 */
export function StageLines({ width, area, objects, shown, colour }: StageLinesProps) {
  const points = useMemo(() => stageLinePoints(width, area, objects), [width, area, objects]);
  const transform = useDerivedValue(() => [{ translateY: stageLineShift(shown.value, width) }]);
  return (
    <Group transform={transform}>
      {PASSES.map((pass) => (
        <PencilPass key={pass.drift} points={points} colour={colour} {...pass} />
      ))}
    </Group>
  );
}

function PencilPass({
  points,
  colour,
  width,
  opacity,
  drift,
}: {
  points: readonly Point[];
  colour: Float32Array;
  width: number;
  opacity: number;
  drift: number;
}) {
  const path = useMemo(() => {
    const builder = Skia.PathBuilder.Make();
    addSmooth(
      builder,
      points.map((point) => ({ x: point.x + drift, y: point.y })),
    );
    return builder.build();
  }, [points, drift]);
  return (
    <Path
      path={path}
      style="stroke"
      strokeWidth={width}
      strokeCap="round"
      color={Float32Array.of(colour[0]!, colour[1]!, colour[2]!, opacity)}
    />
  );
}
