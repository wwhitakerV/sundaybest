import { useMemo } from "react";
import { Canvas, Group } from "@shopify/react-native-skia";
import { useDerivedValue, type SharedValue } from "react-native-reanimated";

import { FORMATION_PAPER } from "@/theme";
import { artOf, useFacultyArt } from "../hooks/use-faculty-art";
import type { BoardStation } from "../logic/board-stations";
import { IDEAL_OBJECTS } from "../logic/formation-ideal";
import { sketchOf } from "../logic/formation-sketch";
import { zoomOthersFade, zoomScale, zoomSculptureFade } from "../logic/journey-motion";
import { placesAt, type HeadingBand } from "../logic/formation-track";
import { withAlpha } from "./ideal-paint";
import { TrackObject } from "./TrackObject";
import { TrackShadow } from "./TrackShadow";
import { TrackSketchLine } from "./TrackSketchLine";
import { TrackSketchMark } from "./TrackSketchMark";

export type FormationTrackBoardProps = {
  width: number;
  height: number;
  /** Where the board's top sits in the canvas: the canvas runs up under the header. */
  top: number;
  /** The heading over the board, on the board: what a passed object fades out under. */
  heading: HeadingBand;
  /** Every station of the plan's board, top to bottom. */
  stations: readonly BoardStation[];
  shown: SharedValue<number>;
  /** The station in hand: only the objects round it are drawn. */
  near: number;
  drawIn: SharedValue<number>;
  accent: string;
  /** Each station's day, for a board that shows one day's sculptures at a time (the journey). */
  days?: readonly number[];
  /** How far it's zoomed into the focused sculpture, 0–1 (`journey-motion`). */
  zoom?: SharedValue<number>;
  testID?: string;
};

/** How many stations above and below the one in hand have their objects drawn: past these they're off the board. */
const DRAWN = { above: 3, below: 8 };

/**
 * The plan's board, in one canvas that runs from under the header to the
 * screen's foot: vIdeal's drawing where vIdeal draws it, never moving —
 * pencil, threads, dots and line art — fading where the objects have left;
 * over it, every object's shadow, alive as it moves (`TrackShadow`), then the
 * objects near the one in hand, riding the track (`placesAt`).
 */
export function FormationTrackBoard({
  width,
  height,
  top,
  heading,
  stations,
  shown,
  near,
  drawIn,
  accent,
  days,
  zoom,
  testID,
}: FormationTrackBoardProps) {
  const sketch = useMemo(() => sketchOf(width), [width]);
  const art = useFacultyArt();
  const objects = useMemo(() => stations.map((station) => station.object), [stations]);
  const places = useDerivedValue(() => {
    const all = placesAt(shown.value, width, heading, objects);
    if (!days) return all;
    const focus = Math.max(0, Math.min(days.length - 1, Math.round(shown.value)));
    const z = zoom ? zoom.value : 0;
    return all.map((place, i) => {
      if (days[i] !== days[focus]) return { ...place, presence: 0 };
      if (z === 0) return place;
      const fade = i === focus ? zoomSculptureFade(z) : zoomOthersFade(z);
      return { ...place, presence: place.presence * fade };
    });
  });
  // Scaled evenly round the focused sculpture's centre, where every focused one sits.
  const anchor = { x: IDEAL_OBJECTS[0]!.x * width, y: IDEAL_OBJECTS[0]!.y * width };
  const zoomed = useDerivedValue(() => [
    { translateX: anchor.x },
    { translateY: anchor.y },
    { scale: zoom ? zoomScale(zoom.value) : 1 },
    { translateX: -anchor.x },
    { translateY: -anchor.y },
  ]);
  const drawing = useDerivedValue(() => (zoom ? zoomOthersFade(zoom.value) : 1));
  const last = stations.length - 1;
  const drawn = stations.flatMap((station, i) =>
    station.object >= 0 &&
    i >= near - DRAWN.above &&
    i <= near + DRAWN.below &&
    (!days || days[i] === days[near])
      ? [{ station, i, image: artOf(art, IDEAL_OBJECTS[station.object]!.id) }]
      : [],
  );
  const colours = useMemo(
    () => ({
      graphite: withAlpha(FORMATION_PAPER.graphite, 1),
      quiet: withAlpha(FORMATION_PAPER.graphite, 0.75),
      red: withAlpha(accent, 1),
      thread: withAlpha(FORMATION_PAPER.connector, 1),
    }),
    [accent],
  );
  const motion = { shown, drawIn, last };
  return (
    <Canvas testID={testID} style={{ width, height }} pointerEvents="none">
      <Group transform={[{ translateY: top }]}>
       <Group transform={zoomed}>
        <Group opacity={drawing}>
          {sketch.lines.map((line, i) => (
            <TrackSketchLine
              key={`line-${i}`}
              line={line}
              colour={line.red ? colours.thread : colours.graphite}
              {...motion}
            />
          ))}
          {sketch.marks.map((mark, i) => (
            <TrackSketchMark
              key={`mark-${i}`}
              mark={mark}
              colour={mark.kind === "dot" || mark.red ? colours.red : colours.quiet}
              {...motion}
            />
          ))}
        </Group>
        {drawn.map(({ station, i, image }) => (
          <TrackShadow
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
          <TrackObject
            key={station.key}
            station={i}
            object={station.object}
            locked={station.locked}
            places={places}
            width={width}
            image={image}
          />
        ))}
       </Group>
      </Group>
    </Canvas>
  );
}
