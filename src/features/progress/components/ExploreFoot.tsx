import { Pressable, StyleSheet, View } from "react-native";
import { MoveRight } from "lucide-react-native";
import Animated, { useAnimatedStyle } from "react-native-reanimated";

import { useArrowDrift } from "@/hooks/use-arrow-drift";
import { pillHitSlop, space, useTheme } from "@/theme";
import { SFProBody } from "@/ui/typography/SFProBody";

/** The arrow beside "What you covered": the size of its words. */
const ARROW_SIZE = 15;

export type ExploreFootProps = {
  /** "1 of 7 days explored", or "3/3 • You're finished". */
  explored: string;
  onExplore: () => void;
};

/**
 * Progress's plan's foot: how many days have been explored, and the way into
 * the week — "What you covered", its arrow drifting right and back without
 * end (`useArrowDrift`).
 */
export function ExploreFoot({ explored, onExplore }: ExploreFootProps) {
  const { colors, icon } = useTheme();
  const drift = useArrowDrift(true);
  const nudge = useAnimatedStyle(() => ({ transform: [{ translateX: drift.get() }] }));
  return (
    <View style={styles.foot}>
      <SFProBody variant="rowDetail" tone="textSupporting">
        {explored}
      </SFProBody>
      {/* Set as a line, beside the one it answers: firmer, in full ink, with its arrow. */}
      <Pressable
        testID="progress-plan-explore"
        accessibilityRole="button"
        hitSlop={pillHitSlop}
        onPress={onExplore}
        style={styles.explore}
      >
        <SFProBody variant="rowDetailStrong" tone="text">
          What you covered
        </SFProBody>
        <Animated.View style={nudge}>
          <MoveRight size={ARROW_SIZE} color={colors.text} strokeWidth={icon.strokeWidthStrong} />
        </Animated.View>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  foot: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  explore: { flexDirection: "row", alignItems: "center", gap: space[4] },
});
