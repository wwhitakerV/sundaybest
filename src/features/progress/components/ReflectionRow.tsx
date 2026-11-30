import { Pressable, StyleSheet, View } from "react-native";
import { ChevronRight } from "lucide-react-native";

import { controlHeight, iconSize, space, useTheme } from "@/theme";
import { SFProBody } from "@/ui/typography/SFProBody";
import type { ReflectionRow as Row } from "../logic/your-words";

export type ReflectionRowProps = {
  row: Row;
  onOpen: () => void;
  testID: string;
};

/** A reflection on Your words' list: its question, two lines at most, its day and date, a chevron. */
export function ReflectionRow({ row, onOpen, testID }: ReflectionRowProps) {
  const theme = useTheme();
  return (
    <Pressable testID={testID} accessibilityRole="button" onPress={onOpen} style={styles.row}>
      <View style={styles.words}>
        <SFProBody numberOfLines={2}>{row.question}</SFProBody>
        <SFProBody variant="rowDetail" tone="textSupporting">
          {row.detail}
        </SFProBody>
      </View>
      <ChevronRight
        size={iconSize.chevron}
        color={theme.colors.textSupporting}
        strokeWidth={theme.icon.strokeWidthStrong}
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: controlHeight.row,
    flexDirection: "row",
    alignItems: "center",
    gap: space[12],
    paddingVertical: space[12],
  },
  words: { flex: 1, gap: space[2] },
});
