import { StyleSheet, View } from "react-native";
import Animated, { useAnimatedStyle, type SharedValue } from "react-native-reanimated";
import { Share } from "lucide-react-native";

import { motion, space } from "@/theme";
import { CompactButton } from "@/ui/atoms/CompactButton";
import { MonoLabel } from "@/ui/typography/MonoLabel";
import { SFProBody } from "@/ui/typography/SFProBody";
import { SerifTitle } from "@/ui/typography/SerifTitle";
/** Each button hugs its words, at least this wide (as Plan complete's). */
const BUTTON_WIDTH = 110;

type Props = {
  end: { title: string; facts: string; kept: readonly string[] };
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
 * still turning, in the room left for it; the plan's name, and what the
 * reader said they'd carry — or, with nothing picked, its numbers in one
 * small line; Done and Share (sharing is to come, so it does nothing yet).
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
        {end.kept.length > 0 ? (
          <Kept kept={end.kept} />
        ) : (
          <MonoLabel variant="labelTracked" tone="textSupporting" style={styles.centred}>
            {end.facts}
          </MonoLabel>
        )}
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

/** What the reader said they'd carry, under a small label, each on its own line. */
function Kept({ kept }: { kept: readonly string[] }) {
  return (
    <View testID="film-end-kept" style={styles.kept}>
      <MonoLabel variant="labelTracked" tone="textSupporting" style={styles.centred}>
        YOU’RE CARRYING
      </MonoLabel>
      {kept.map((pick) => (
        <SFProBody key={pick} variant="body" numberOfLines={2} style={styles.centred}>
          {pick}
        </SFProBody>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { flex: 1, gap: space[24] },
  // Under the planet; with many picks it gives way, so Done and Share stay on screen.
  words: { gap: space[8], flexShrink: 1, overflow: "hidden" },
  kept: { gap: space[8], marginTop: space[8] },
  centred: { textAlign: "center" },
  actions: { flexDirection: "row", justifyContent: "center", gap: space[12] },
});
