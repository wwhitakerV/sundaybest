import { Pressable, StyleSheet, View } from "react-native";
import { ChevronRight, Lock } from "lucide-react-native";

import { QuickCheckCapsule } from "@/entities/study";
import { controlHeight, iconSize, space, useTheme } from "@/theme";
import { CompactButton } from "@/ui/atoms/CompactButton";
import { MonoLabel } from "@/ui/typography/MonoLabel";
import { SFProBody } from "@/ui/typography/SFProBody";
import type { DayRowView } from "../logic/quick-check-list";

export type QuickCheckDayRowProps = {
  row: DayRowView;
  /** A day taken: its review. */
  onOpen: () => void;
  /** A day ready, or under way: its Quick Check. */
  onStart: () => void;
  testID: string;
};

/**
 * One day on the Quick Check list, as it stands: taken — its title, passage
 * and what it missed, its capsule, a chevron, opening its review; ready to
 * take or under way — its title over a red label, and a black Start or
 * Continue; or waiting on its study or its date — quiet, with a lock, and
 * not pressed.
 */
export function QuickCheckDayRow({ row, onOpen, onStart, testID }: QuickCheckDayRowProps) {
  const theme = useTheme();

  if (row.state === "studyLeft" || row.state === "notOpen") {
    return (
      <View testID={testID} style={styles.row}>
        <View style={styles.words}>
          <SFProBody tone="textSupporting">{row.title}</SFProBody>
          <SFProBody variant="rowDetail" tone="textMuted">
            {row.detail}
          </SFProBody>
        </View>
        <Lock
          size={iconSize.chevron}
          color={theme.colors.textMuted}
          strokeWidth={theme.icon.strokeWidth}
        />
      </View>
    );
  }

  if (row.state === "ready" || row.state === "partway") {
    return (
      <Pressable testID={testID} accessibilityRole="button" onPress={onStart} style={styles.row}>
        <View style={styles.words}>
          <SFProBody>{row.title}</SFProBody>
          <MonoLabel variant="labelTracked" tone="accent" style={styles.caps}>
            {row.label}
          </MonoLabel>
        </View>
        <CompactButton
          testID={`${testID}-start`}
          label={row.action}
          tone="dark"
          onPress={onStart}
        />
      </Pressable>
    );
  }

  if (row.state !== "taken") return null;
  return (
    <Pressable testID={testID} accessibilityRole="button" onPress={onOpen} style={styles.row}>
      <View style={styles.words}>
        <SFProBody>{row.title}</SFProBody>
        <SFProBody variant="rowDetail" tone="textSupporting">
          {row.detail}
        </SFProBody>
      </View>
      <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <QuickCheckCapsule dots={row.dots} size="small" />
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
  caps: { textTransform: "uppercase" },
});
