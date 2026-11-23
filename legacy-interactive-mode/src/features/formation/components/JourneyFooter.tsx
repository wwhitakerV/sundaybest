import { StyleSheet, View } from "react-native";
import Animated, { useAnimatedStyle, type SharedValue } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Check, Lock } from "lucide-react-native";

import { iconSize, space, useTheme } from "@/theme";
import { Button } from "@/ui/atoms/Button";
import { useFrameClearance } from "@/ui/organisms/ScrollFrame";
import { PAGE_INSET } from "@/ui/organisms/Screen";
import { SFProBody } from "@/ui/typography/SFProBody";
import type { BoardStation } from "../logic/board-stations";

/** The action's width: the same for Start, Continue and Open again, so the row never shifts. */
const ACTION_WIDTH = 148;

export type JourneyFooterProps = {
  /** The focused step. */
  station: BoardStation | undefined;
  /** The screen's width. */
  width: number;
  /** A day's band is over it: it takes no touch. */
  covered: boolean;
  /** How strong it is, as the board zooms into a sculpture. */
  strength: SharedValue<number>;
  onOpen: () => void;
  testID: string;
};

/** What the footer says of a step: a mark, then its words. Never colour alone. */
function FooterWords({ station }: { station: BoardStation }) {
  const { colors } = useTheme();
  if (station.locked) {
    return (
      <View style={styles.words}>
        <Lock size={iconSize.pillChevron} color={colors.textMuted} />
        <SFProBody variant="rowDetail" tone="textMuted">
          {station.opens}
        </SFProBody>
      </View>
    );
  }
  if (station.finished) {
    return (
      <View style={styles.words}>
        <Check size={iconSize.pillChevron} color={colors.textSupporting} />
        <SFProBody variant="rowDetail" tone="textSupporting">
          Finished
        </SFProBody>
      </View>
    );
  }
  return (
    <SFProBody variant="rowDetail" tone="textSupporting">
      {station.step}
    </SFProBody>
  );
}

/**
 * The journey's permanent foot, under a faint line: where the focused step
 * sits, and the way into it. It stays put as the board moves, changing as a
 * new step comes into focus.
 */
export function JourneyFooter({ station, width, covered, strength, onOpen, testID }: JourneyFooterProps) {
  const fading = useAnimatedStyle(() => ({ opacity: strength.value }));
  const { colors } = useTheme();
  const clearance = useFrameClearance();
  const insets = useSafeAreaInsets();
  return (
    <Animated.View
      testID={testID}
      pointerEvents={covered ? "none" : "auto"}
      style={[
        styles.foot,
        {
          width,
          bottom: -clearance.bottom,
          paddingBottom: Math.max(insets.bottom, space[12]),
          backgroundColor: colors.background,
          borderTopColor: colors.divider,
        },
        fading,
      ]}
    >
      {station && <FooterWords station={station} />}
      {station?.action && (
        <View style={styles.action}>
          <Button testID={`${testID}-action`} label={station.action} onPress={onOpen} />
        </View>
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  foot: {
    position: "absolute",
    left: -PAGE_INSET,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingTop: space[12],
    paddingHorizontal: PAGE_INSET,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  words: { flexDirection: "row", alignItems: "center", gap: space[6] },
  action: { width: ACTION_WIDTH },
});
