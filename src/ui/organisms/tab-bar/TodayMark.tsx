import { useEffect } from "react";
import { StyleSheet, View } from "react-native";
import Animated, {
  interpolate,
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  type SharedValue,
} from "react-native-reanimated";

import { motion, radius, useTheme } from "@/theme";
import { SFProLabel } from "@/ui/typography/SFProLabel";
import { TAB_HEIGHT } from "./tab-bar-geometry";

/** Today's number, white on a disc of the accent: round its number, inside the bar's height. */
const TODAY_DISC = 26;
/** The ring the disc grows into, the pill's own size: 3pt of the accent inside its edge. */
const RING_WIDTH = 3;
/** The pill sits a point above its slot (`TabRow`'s indicator), so the grown ring does too. */
const PILL_RAISE = 1;
/** The bar's one spring, as the pill's and the slots' — so the ring grows as the pill arrives. */
const SPRING = { ...motion.slide, reduceMotion: ReduceMotion.System } as const;

export type TodayMarkProps = {
  number: number;
  /** Whether today is the day shown: its disc has grown into the pill's ring. */
  shown: boolean;
  /** Its slot's width as it springs, so the grown ring keeps to the pill. */
  slotWidth: SharedValue<number>;
  testID: string;
};

/**
 * Today on the day bar. Not shown: its number white on a red disc. Shown:
 * the disc grows into a 3pt red ring the pill's own size as the pill slides
 * and widens to it — the grey pill fading out as it grows, on the same
 * spring (`TabRow`'s `indicatorFaded`) — its fill fading
 * as it grows, and the number becomes "Day 3" in red. Picked away, it
 * shrinks back to the disc.
 */
export function TodayMark({ number, shown, slotWidth, testID }: TodayMarkProps) {
  const theme = useTheme();
  const grown = useSharedValue(shown ? 1 : 0);
  useEffect(() => {
    grown.set(withSpring(shown ? 1 : 0, SPRING));
  }, [shown, grown]);

  const ringStyle = useAnimatedStyle(() => {
    const progress = grown.get();
    const width = interpolate(progress, [0, 1], [TODAY_DISC, slotWidth.get()]);
    const height = interpolate(progress, [0, 1], [TODAY_DISC, TAB_HEIGHT]);
    return {
      width,
      height,
      left: (slotWidth.get() - width) / 2,
      top: (TAB_HEIGHT - height) / 2 - PILL_RAISE * progress,
    };
  });
  const fillStyle = useAnimatedStyle(() => ({ opacity: 1 - grown.get() }));
  const numeralStyle = useAnimatedStyle(() => ({ opacity: 1 - grown.get() }));
  const wordsStyle = useAnimatedStyle(() => ({ opacity: grown.get() }));

  return (
    <>
      <Animated.View
        testID={testID}
        pointerEvents="none"
        style={[styles.ring, { borderColor: theme.colors.accent }, ringStyle]}
      >
        <Animated.View style={[styles.fill, { backgroundColor: theme.colors.accent }, fillStyle]} />
      </Animated.View>
      <View>
        <Animated.View style={wordsStyle}>
          <SFProLabel variant="dayBar" tone="accent" numberOfLines={1}>
            {`Day ${number}`}
          </SFProLabel>
        </Animated.View>
        <Animated.View style={[styles.numeral, numeralStyle]}>
          <SFProLabel variant="dayBar" tone="onAccent" numberOfLines={1}>
            {String(number)}
          </SFProLabel>
        </Animated.View>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  ring: {
    position: "absolute",
    borderWidth: RING_WIDTH,
    borderRadius: radius.pill,
    overflow: "hidden",
  },
  fill: { ...StyleSheet.absoluteFill },
  // Over "Day 3", centred on it: the two words trade places as the disc grows.
  numeral: { ...StyleSheet.absoluteFill, alignItems: "center", justifyContent: "center" },
});
