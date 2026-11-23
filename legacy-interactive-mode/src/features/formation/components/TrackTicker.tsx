import { StyleSheet, View } from "react-native";
import Animated, { useAnimatedStyle, type SharedValue } from "react-native-reanimated";

import { FORMATION_PAPER, useTheme } from "@/theme";
import { STATIONS_PER_DAY } from "../logic/board-stations";

/** The rail's marks: how far apart, how long and how heavy; the day's own, longer; the one in hand, longest. */
const TICK = { every: 14, length: 8, day: 12, weight: 1.5, inHand: 16 };
/** How strong the rail's marks are, against the paper. */
const RAIL_STRENGTH = 0.45;
const MARKS = Array.from({ length: STATIONS_PER_DAY }, (_, i) => i);

export type TrackTickerProps = { shown: SharedValue<number>; testID?: string };

/**
 * A slim vertical rail for the day in hand — a mark to each of its
 * stations, its own first and longer — and a longer red mark on the one in
 * hand, sliding with the track, one to one with the finger, and catching in
 * each notch with it. Into the next day, it starts again at the top.
 */
export function TrackTicker({ shown, testID }: TrackTickerProps) {
  const { colors } = useTheme();
  const marker = useAnimatedStyle(() => {
    const day = Math.max(0, Math.floor((shown.value + 0.5) / STATIONS_PER_DAY));
    return { transform: [{ translateY: (shown.value - day * STATIONS_PER_DAY) * TICK.every }] };
  });
  return (
    <View
      testID={testID}
      pointerEvents="none"
      style={{ width: TICK.inHand, height: TICK.every * (STATIONS_PER_DAY - 1) + TICK.weight }}
    >
      {MARKS.map((i) => (
        <View
          key={`mark-${i}`}
          style={[
            styles.tick,
            {
              top: i * TICK.every,
              width: i === 0 ? TICK.day : TICK.length,
              backgroundColor: FORMATION_PAPER.graphite,
              opacity: RAIL_STRENGTH,
            },
          ]}
        />
      ))}
      <Animated.View style={[styles.marker, { backgroundColor: colors.accent }, marker]} />
    </View>
  );
}

const styles = StyleSheet.create({
  tick: { position: "absolute", left: 0, height: TICK.weight },
  marker: { position: "absolute", top: 0, left: 0, width: TICK.inHand, height: TICK.weight },
});
