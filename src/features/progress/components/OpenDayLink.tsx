import { Pressable, StyleSheet } from "react-native";
import { ChevronRight } from "lucide-react-native";

import { controlHeight, iconSize, space, useTheme } from "@/theme";
import { SFProBody } from "@/ui/typography/SFProBody";

export type OpenDayLinkProps = {
  dayNumber: number;
  onPress: () => void;
  testID: string;
};

/**
 * The way back to a day, the same wherever it's offered — last in its entry,
 * "Open Day 3 ›" as a line of text, tapped at Apple's 44pt.
 */
export function OpenDayLink({ dayNumber, onPress, testID }: OpenDayLinkProps) {
  const theme = useTheme();
  const words = `Open Day ${dayNumber}`;
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={words}
      onPress={onPress}
      style={styles.link}
    >
      <SFProBody variant="rowDetailStrong">{words}</SFProBody>
      <ChevronRight
        size={iconSize.pillChevron}
        color={theme.colors.text}
        strokeWidth={theme.icon.strokeWidthStrong}
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  link: {
    minHeight: controlHeight.hitTarget,
    flexDirection: "row",
    alignItems: "center",
    gap: space[4],
    alignSelf: "flex-start",
  },
});
