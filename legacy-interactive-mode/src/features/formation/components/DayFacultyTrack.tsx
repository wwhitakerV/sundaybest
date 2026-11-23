import { useMemo } from "react";
import { StyleSheet, View, useWindowDimensions } from "react-native";
import { Canvas, Circle, Path, Skia } from "@shopify/react-native-skia";

import { FORMATION_PAPER, space, useTheme } from "@/theme";
import { SerifTitle } from "@/ui/typography/SerifTitle";
import type { BoardStation } from "../logic/board-stations";
import { dayTrackOf } from "../logic/day-track";
import { withAlpha } from "./ideal-paint";
import { addSmooth } from "./track-path";
import { TrackAccents } from "./TrackAccents";

type Faculty = NonNullable<BoardStation["facultyNow"]>;

/** How far under the title and what's with it it sits. */
const LOWERED = space[40];
/** The line's room, tall enough for its flow and the drawing round the stop in hand (points). */
const TRACK_HEIGHT = 72;
/** The one stop on the line, the one in hand, and the ring round it (points): the others are only their names. */
const STOP = { now: 5, ring: 10 };
/** The line's weight, and how strong it is: muted the whole way across. */
const LINE = { width: 0.9, strength: 0.3 };
/** How strong the ring round the one in hand is. */
const RING_STRENGTH = 0.35;

function pathThrough(points: readonly { x: number; y: number }[]) {
  const builder = Skia.PathBuilder.Make();
  addSmooth(builder, points);
  return builder.build();
}

/**
 * The day's faculties across the screen on one flowing line, as a day's
 * screen introduces where the reader takes it up: the one in hand in the
 * middle, in full ink on the line's one stop, those before and after running off
 * either side, never all on the screen. Words and a line only — the
 * sculptures wait for the board.
 */
export function DayFacultyTrack({ faculty }: { faculty: Faculty }) {
  const { colors } = useTheme();
  const { width } = useWindowDimensions();
  const at = Math.max(0, faculty.steps.findIndex((step) => step.state === "now"));
  const track = useMemo(
    () => dayTrackOf(faculty.steps.length, at, width, TRACK_HEIGHT),
    [faculty.steps.length, at, width],
  );
  const now = track.stops[at]!;
  const paint = useMemo(
    () => ({
      line: pathThrough(track.line),
      colour: withAlpha(FORMATION_PAPER.graphite, LINE.strength),
      ring: withAlpha(colors.text, RING_STRENGTH),
    }),
    [track, colors.text],
  );
  return (
    <View
      testID="day-band-faculties"
      accessible
      accessibilityLabel={`${faculty.name}, step ${at + 1} of ${faculty.steps.length}`}
      style={[styles.track, { width }]}
    >
      <View style={styles.names}>
        {faculty.steps.map((step, i) => (
          <View
            key={step.name}
            style={[
              styles.name,
              { left: track.stops[i]!.x - track.nameRoom, width: track.nameRoom * 2 },
            ]}
          >
            <SerifTitle
              variant="title"
              numberOfLines={1}
              tone={step.state === "now" ? "text" : step.state === "done" ? "textSupporting" : "textMuted"}
            >
              {step.name}
            </SerifTitle>
          </View>
        ))}
      </View>
      <Canvas style={{ width, height: TRACK_HEIGHT }} pointerEvents="none">
        <Path path={paint.line} style="stroke" strokeWidth={LINE.width} color={paint.colour} />
        <TrackAccents at={now} />
        <Circle cx={now.x} cy={now.y} r={STOP.ring} style="stroke" strokeWidth={LINE.width} color={paint.ring} />
        <Circle cx={now.x} cy={now.y} r={STOP.now} color={colors.text} />
      </Canvas>
    </View>
  );
}

const styles = StyleSheet.create({
  track: { marginTop: LOWERED, overflow: "hidden", gap: space[8] },
  names: { height: space[32] },
  name: { position: "absolute", top: 0, alignItems: "center" },
});
