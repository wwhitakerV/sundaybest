import { Pressable, StyleSheet, View } from "react-native";
import Animated, { useAnimatedStyle, type SharedValue } from "react-native-reanimated";
import { Check } from "lucide-react-native";

import { controlHeight, motion, radius, space, useTheme } from "@/theme";
import { SFProBody } from "@/ui/typography/SFProBody";

/** The mark's circle, as a picked day's in Daily reminder: black and filled once picked. */
const MARK = 24;
const MARK_ICON = 14;
const MARK_RING = 1.5;

type Props = {
  text: string;
  picked: boolean;
  /** When it fades in, on the film's clock (ms). */
  at: number;
  time: SharedValue<number>;
  instant: boolean;
  onPress: () => void;
  testID: string;
};

/**
 * One thing the reader might carry from the plan: a round mark, filled black
 * with a white check once it's picked, and the words beside it. Fading in at
 * `at`; tapping picks it or lets it go. Nothing changes when it's pressed.
 */
export function CarryChoice({ text, picked, at, time, instant, onPress, testID }: Props) {
  const { colors, icon } = useTheme();
  const shown = useAnimatedStyle(() => ({
    opacity: instant ? 1 : Math.min(1, Math.max(0, (time.get() - at) / motion.film.optionFadeMs)),
  }));
  const mark = picked
    ? { backgroundColor: colors.text, borderColor: colors.text }
    : { borderColor: colors.borderStrong };
  return (
    <Animated.View style={shown}>
      <Pressable
        testID={testID}
        accessibilityRole="checkbox"
        accessibilityState={{ checked: picked }}
        accessibilityLabel={text}
        onPress={onPress}
        style={styles.row}
      >
        <View style={[styles.mark, mark]}>
          {picked && (
            <Check size={MARK_ICON} color={colors.background} strokeWidth={icon.strokeWidth} />
          )}
        </View>
        <SFProBody variant="body" style={styles.words}>
          {text}
        </SFProBody>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: space[12],
    minHeight: controlHeight.hitTarget,
    paddingVertical: space[8],
  },
  mark: {
    width: MARK,
    height: MARK,
    borderRadius: radius.pill,
    borderWidth: MARK_RING,
    alignItems: "center",
    justifyContent: "center",
  },
  words: { flex: 1 },
});
