import { StyleSheet, View } from "react-native";
import Animated, { useAnimatedStyle, type SharedValue } from "react-native-reanimated";
import { Share } from "lucide-react-native";

import { motion, space } from "@/theme";
import { CompactButton } from "@/ui/atoms/CompactButton";
import { MonoLabel } from "@/ui/typography/MonoLabel";
import { SerifTitle } from "@/ui/typography/SerifTitle";
/** Each button hugs its words, at least this wide (as Plan complete's). */
const BUTTON_WIDTH = 110;

type Props = {
  end: { title: string; facts: string };
  /** When the end card starts, on the film's clock (ms). */
  start: number;
  time: SharedValue<number>;
  instant: boolean;
  /** How far down its room the film's planet's room ends: its words start there. */
  planetFoot: number;
  onDone: () => void;
};

/**
 * The film's last card, back on the app's white: the planet as it is now,
 * still turning, in the room left for it; the plan's name and its numbers
 * in one small line; Done and Share (sharing is to come, so it does nothing yet).
 * It comes in as the white has spread, and stays.
 */
export function EndCard({ end, start, time, instant, planetFoot, onDone }: Props) {
  const { washMs, endMs } = motion.film;
  const shown = useAnimatedStyle(() => ({
    opacity: instant ? 1 : Math.min(1, Math.max(0, (time.get() - start - washMs / 2) / endMs)),
  }));
  return (
    <Animated.View testID="film-end" style={[styles.card, shown]}>
      {/* Progress's own planet comes back here (`ProgressPlanet`), drawn above the card. */}
      <View style={{ height: planetFoot }} />
      <View style={styles.words}>
        <SerifTitle variant="title" accessibilityRole="header" style={styles.centred}>
          {end.title}
        </SerifTitle>
        <MonoLabel variant="labelTracked" tone="textSupporting" style={styles.centred}>
          {end.facts}
        </MonoLabel>
      </View>
      <View style={styles.actions}>
        <CompactButton
          testID="film-done-button"
          label="Done"
          tone="light"
          minWidth={BUTTON_WIDTH}
          onPress={onDone}
        />
        <CompactButton
          testID="film-share-button"
          label="Share"
          icon={Share}
          tone="dark"
          minWidth={BUTTON_WIDTH}
          onPress={() => undefined}
        />
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: { flex: 1, gap: space[24] },
  // Under the planet; it gives way before Done and Share ever leave the screen.
  words: { gap: space[8], flexShrink: 1, overflow: "hidden" },
  centred: { textAlign: "center" },
  actions: { flexDirection: "row", justifyContent: "center", gap: space[12] },
});
