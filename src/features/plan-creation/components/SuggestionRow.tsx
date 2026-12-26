import { Pressable, StyleSheet } from "react-native";
import type { LucideIcon } from "lucide-react-native";

import { controlHeight, iconSize, space, useTheme } from "@/theme";
import { SFProBody } from "@/ui/typography/SFProBody";

export type SuggestionRowProps = {
  icon: LucideIcon;
  term: string;
  onPress: () => void;
  testID: string;
};

/** A search to run, as iOS suggests one: a quiet icon and the words, the whole row tapped. */
export function SuggestionRow({ icon: Icon, term, onPress, testID }: SuggestionRowProps) {
  const theme = useTheme();

  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={`Search ${term}`}
      onPress={onPress}
      style={styles.row}
    >
      <Icon
        size={iconSize.row}
        color={theme.colors.textSupporting}
        strokeWidth={theme.icon.strokeWidth}
      />
      <SFProBody numberOfLines={1} style={styles.term}>
        {term}
      </SFProBody>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: controlHeight.hitTarget,
    flexDirection: "row",
    alignItems: "center",
    gap: space[12],
  },
  term: { flex: 1 },
});
