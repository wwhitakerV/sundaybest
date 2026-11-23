import { StyleSheet, View } from "react-native";

import { space, useTheme } from "@/theme";
import { PAGE_INSET } from "@/ui/organisms/Screen";
import { DisplayTitle } from "@/ui/typography/DisplayTitle";
import { SFProBody } from "@/ui/typography/SFProBody";

/** The soft edge of the page's white round each letter, so a balloon passing behind never swallows them. */
const HALO_RADIUS = 8;

export type CoachWordsProps = {
  title: string;
  detail: string;
  /** Where the line is: the words keep to the sky above it. */
  lineY: number;
};

/**
 * The coach's words, large, in the board's sky — no card, no box: what to
 * do, or what just happened, and a line more. Read aloud as they change.
 */
export function CoachWords({ title, detail, lineY }: CoachWordsProps) {
  const { colors } = useTheme();
  const halo = {
    textShadowColor: colors.background,
    textShadowRadius: HALO_RADIUS,
    textShadowOffset: { width: 0, height: 0 },
  };
  return (
    <View pointerEvents="none" style={[styles.sky, { height: lineY }]}>
      <DisplayTitle
        testID="rise-coach-title"
        variant="page"
        accessibilityRole="header"
        accessibilityLiveRegion="polite"
        style={halo}
      >
        {title}
      </DisplayTitle>
      <SFProBody variant="bodyLoose" tone="text" style={halo}>
        {detail}
      </SFProBody>
    </View>
  );
}

const styles = StyleSheet.create({
  sky: {
    position: "absolute",
    top: 0,
    left: PAGE_INSET,
    right: PAGE_INSET,
    paddingTop: space[16],
    gap: space[8],
  },
});
