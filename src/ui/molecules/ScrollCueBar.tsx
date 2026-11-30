import { useState, type ReactNode } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { ChevronDown } from "lucide-react-native";
import Animated, {
  runOnJS,
  useAnimatedReaction,
  useAnimatedStyle,
  type SharedValue,
} from "react-native-reanimated";

import { useArrowDrift } from "@/hooks/use-arrow-drift";
import { controlHeight, iconSize, motion, space, useTheme } from "@/theme";
import { MonoLabel } from "@/ui/typography/MonoLabel";

const { goneAt } = motion.scrollCue;
/** How far down the page has scrolled when the cue has gone. */
export const SCROLL_CUE_GONE_AT = goneAt;

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export type ScrollCueBarProps = {
  /** What's below, in tracked capitals ("TODAY IN REVIEW"). */
  label: string;
  /** What VoiceOver says tapping it does. */
  hint: string;
  /** Takes the reader down to it. */
  onCue: () => void;
  /** How far down the page is scrolled: the cue goes as the page leaves its top. */
  scrolled: SharedValue<number>;
  /** The page's way on, at the bar's right (a `CompactButton`). */
  action: ReactNode;
  /** Once it's in place to be seen (its dock risen): its chevron starts drifting. */
  bobbing: boolean;
  testID: string;
};

/**
 * A dock's bar for a page whose first screen is the moment and whose
 * details wait below it: at the left, a cue saying what's below — its name
 * in tracked capitals and a chevron that, once it's in place to be seen
 * (`bobbing`), drifts slowly down and back, and keeps on (`useArrowDrift`)
 * (`motion.scrollCue`), with no fill — tapped, it takes the reader down;
 * at the right, the page's way on. The cue fades as the page leaves its
 * top and comes back when it returns; the way on stays put.
 */
export function ScrollCueBar({
  label,
  hint,
  onCue,
  scrolled,
  action,
  bobbing,
  testID,
}: ScrollCueBarProps) {
  const { colors, icon } = useTheme();
  const drift = useArrowDrift(bobbing);
  const [gone, setGone] = useState(false);

  useAnimatedReaction(
    () => scrolled.get() >= goneAt,
    (now, before) => {
      if (now !== before) runOnJS(setGone)(now);
    },
  );
  const fade = useAnimatedStyle(() => ({
    opacity: Math.min(1, Math.max(0, 1 - scrolled.get() / goneAt)),
  }));
  const bob = useAnimatedStyle(() => ({ transform: [{ translateY: drift.get() }] }));

  return (
    <View testID={testID} style={styles.bar}>
      <AnimatedPressable
        testID={`${testID}-cue`}
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityHint={hint}
        pointerEvents={gone ? "none" : "auto"}
        onPress={onCue}
        style={[styles.cue, fade]}
      >
        <MonoLabel variant="labelTracked" tone="text">
          {label}
        </MonoLabel>
        <Animated.View style={bob}>
          <ChevronDown
            size={iconSize.chevron}
            color={colors.text}
            strokeWidth={icon.strokeWidthStrong}
          />
        </Animated.View>
      </AnimatedPressable>
      {action}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  // About seven tenths of the bar: the cue's whole width taps, however short its words.
  cue: {
    flex: 7,
    minHeight: controlHeight.hitTarget,
    flexDirection: "row",
    alignItems: "center",
    gap: space[8],
  },
});
