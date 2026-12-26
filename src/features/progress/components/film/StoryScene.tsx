import { StyleSheet, View } from "react-native";
import Animated, { useAnimatedStyle, type SharedValue } from "react-native-reanimated";

import { motion, space, useTheme } from "@/theme";
import { MonoLabel } from "@/ui/typography/MonoLabel";
import type { FilmScene } from "../../logic/film";
import { lineStarts, typedAt } from "../../logic/film-timeline";
import { FilmLineView } from "./FilmLineView";

/**
 * Where a story told a line to a screen sits, down the space under the
 * bars: a fixed place, so a day's label never moves as its lines change,
 * whether a line takes one row or two. About where centred words start.
 */
const PARTED_TOP = "38%";

/** The short rule over a reflection's day: in the scene's mark colour. */
const RULE = { width: 28, height: 2 };

type Props = {
  scene: FilmScene;
  /** When the scene starts, on the film's clock (ms). */
  start: number;
  time: SharedValue<number>;
  instant: boolean;
};

/**
 * A told scene: its lines typing in one after another in the middle of the
 * screen, and, under a reader's own words, a short rule and their day once
 * they're typed. A screen of a part told a line at a time (its `group`)
 * starts at a fixed place, its label held still from the screen before.
 */
export function StoryScene({ scene, start, time, instant }: Props) {
  const starts = lineStarts(scene);
  const typed = start + typedAt(scene);
  const parted = scene.group !== undefined;
  return (
    <View style={[styles.scene, parted && styles.parted]}>
      {scene.lines.map((line, index) => (
        <FilmLineView
          key={line.key}
          testID={`film-line-${line.key}`}
          line={line}
          at={start + (starts.at(index) ?? 0)}
          time={time}
          instant={instant}
          labelHeld={scene.labelHeld === true}
        />
      ))}
      {scene.foot !== undefined && (
        <Foot foot={scene.foot} after={typed} time={time} instant={instant} />
      )}
    </View>
  );
}

/** A reader's day, under their words: a short rule, then "DAY 4". */
function Foot({
  foot,
  after,
  time,
  instant,
}: {
  foot: string;
  after: number;
  time: SharedValue<number>;
  instant: boolean;
}) {
  const { colors } = useTheme();
  const shown = useAnimatedStyle(() => ({
    opacity: instant ? 1 : Math.min(1, Math.max(0, (time.get() - after) / motion.film.footFadeMs)),
  }));
  return (
    <Animated.View style={[styles.foot, shown]}>
      <View style={[RULE, { backgroundColor: colors.accent }]} />
      <MonoLabel variant="labelTracked" tone="textMuted">
        {foot}
      </MonoLabel>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  scene: { flex: 1, gap: space[24], justifyContent: "center" },
  parted: { justifyContent: "flex-start", paddingTop: PARTED_TOP },
  foot: { gap: space[10] },
});
