import { StyleSheet, View } from "react-native";
import Animated, { useAnimatedStyle, type SharedValue } from "react-native-reanimated";

import { space, useTheme } from "@/theme";

/** A segment's line: thin, as a story's. */
const BAR = 2;

type Props = {
  /** When each part starts and how long it lasts, on the film's clock (ms) — a day over all its screens (`barSpans`), the end card left out. */
  starts: readonly number[];
  lengths: readonly number[];
  time: SharedValue<number>;
};

/**
 * How far the film has played: a thin segment for each part — a day told
 * over several screens is one — filling in its ink as it plays, the parts
 * played full and those to come faint.
 */
export function FilmProgress({ starts, lengths, time }: Props) {
  return (
    <View
      style={styles.row}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {starts.map((start, index) => (
        <Segment
          // A segment is its part's place in the film.
          key={`segment-${String(index)}`}
          start={start}
          length={lengths.at(index) ?? 1}
          time={time}
        />
      ))}
    </View>
  );
}

function Segment({
  start,
  length,
  time,
}: {
  start: number;
  length: number;
  time: SharedValue<number>;
}) {
  const { colors } = useTheme();
  const filled = useAnimatedStyle(() => ({
    transform: [{ scaleX: Math.min(1, Math.max(0, (time.get() - start) / length)) }],
  }));
  return (
    <View style={[styles.track, { backgroundColor: colors.textInactive }]}>
      <Animated.View style={[styles.fill, { backgroundColor: colors.text }, filled]} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", gap: space[4] },
  track: { flex: 1, height: BAR, overflow: "hidden" },
  fill: { ...StyleSheet.absoluteFill, transformOrigin: "left" },
});
