import { useState } from "react";
import { StyleSheet, View, useWindowDimensions } from "react-native";
import Animated, {
  runOnJS,
  useAnimatedReaction,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming,
  type SharedValue,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ChevronDown, ChevronUp } from "lucide-react-native";

import { useReduceMotion } from "@/core/accessibility/use-reduce-motion";
import { iconSize, motion, space, useTheme } from "@/theme";
import { RoundedEdge } from "@/ui/atoms/RoundedEdge";
import { StatusBarTone } from "@/ui/organisms/status-bar/tone";
import { SFProBody } from "@/ui/typography/SFProBody";
import { bandFill, type BandNow } from "../logic/day-band";

/**
 * How full the band is once it has filled the screen (a hair under, as its
 * edges ease in), and how tall the cue is taken to be until it's measured
 * (points).
 */
const CUE = { filled: 0.995, height: 72 };
/**
 * The arch at the top of its sides: the white above meets it in a rounded
 * window, as the page does under Home's study bar (`RoundedEdge`). Its radius is
 * a current iPhone's screen corner, about 47 to 62 points by model, which iOS has
 * no public way to ask: so the window echoes the phone's own. How soon it shows
 * as the section grows, of the growth: it hangs over its top edge.
 */
const ARCH = { radius: 55, showsBy: 0.15 };

export type DayBandCueProps = {
  band: SharedValue<BandNow | null>;
  /** Which edge it grows from: the way on at the foot, the way back at the head. */
  edge: "top" | "bottom";
  testID: string;
};

/**
 * Which way a day's band goes from here: a black section full bleed across its
 * foot, and across its head when there's a day above it. Anchored to the
 * screen's edge, it grows into the page a moment after the band has filled the
 * screen, its words staying put as its inner edge passes over them, the arch of
 * its corners riding that edge, and shrinks back as the band starts to collapse.
 */
export function DayBandCue({ band, edge, testID }: DayBandCueProps) {
  const { colors } = useTheme();
  const { height: screen } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const reduceMotion = useReduceMotion();
  const full = useSharedValue(CUE.height);
  const [open, setOpen] = useState(false);
  const rise = useSharedValue(0);
  const { delayMs, rise: springUp, fallMs } = motion.dayBandCue;
  useAnimatedReaction(
    () =>
      band.value !== null &&
      bandFill(band.value, screen) >= CUE.filled &&
      // The very top of the page has nowhere to go back to.
      (edge === "bottom" || band.value.station > 0),
    (filled, before) => {
      if (filled === before) return;
      runOnJS(setOpen)(filled);
      if (!filled) {
        rise.set(withTiming(0, { duration: reduceMotion ? 0 : fallMs }));
        return;
      }
      rise.set(reduceMotion ? 1 : withDelay(delayMs, withSpring(1, springUp)));
    },
  );
  const growth = useAnimatedStyle(() => ({ height: rise.value * full.value }));
  const arch = useAnimatedStyle(() => ({ opacity: Math.min(1, rise.value / ARCH.showsBy) }));
  const atTop = edge === "top";
  const Chevron = atTop ? ChevronUp : ChevronDown;
  const outer = atTop
    ? { paddingTop: Math.max(insets.top, space[16]), paddingBottom: space[16] }
    : { paddingTop: space[16], paddingBottom: Math.max(insets.bottom, space[16]) };
  return (
    <Animated.View
      testID={testID}
      style={[
        styles.cue,
        atTop ? styles.atTop : styles.atBottom,
        { backgroundColor: colors.controlPrimary },
        growth,
      ]}
    >
      {/* The clock and battery stay readable over the black at the screen's head. */}
      {atTop && open && <StatusBarTone light />}
      <Animated.View style={[styles.arch, atTop ? styles.archUnder : styles.archOver, arch]}>
        <RoundedEdge
          radius={ARCH.radius}
          inset={0}
          colour={colors.controlPrimary}
          flipped={!atTop}
        />
      </Animated.View>
      <View style={styles.clip}>
        <View
          onLayout={(event) => full.set(event.nativeEvent.layout.height)}
          style={[styles.words, atTop ? styles.atTop : styles.atBottom, outer]}
        >
          <SFProBody variant="rowDetail" tone="onControlPrimary">
            {atTop ? "Scroll to go back" : "Scroll to continue"}
          </SFProBody>
          <Chevron size={iconSize.pillChevron} color={colors.onControlPrimary} />
        </View>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  cue: { position: "absolute", left: 0, right: 0 },
  atTop: { top: 0 },
  atBottom: { bottom: 0 },
  arch: { position: "absolute", left: 0, right: 0 },
  archOver: { top: -ARCH.radius },
  archUnder: { bottom: -ARCH.radius },
  clip: { ...StyleSheet.absoluteFill, overflow: "hidden" },
  words: {
    position: "absolute",
    left: 0,
    right: 0,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: space[4],
  },
});
