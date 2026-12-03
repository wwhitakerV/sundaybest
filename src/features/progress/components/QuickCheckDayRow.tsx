import { StyleSheet, View } from "react-native";
import { Lock } from "lucide-react-native";

import { QuickCheckCapsule } from "@/entities/study";
import { iconSize, space, useTheme } from "@/theme";
import { CompactButton } from "@/ui/atoms/CompactButton";
import { SFProBody } from "@/ui/typography/SFProBody";
import type { DayRowView } from "../logic/quick-check-list";
import { ProgressEntry } from "./ProgressEntry";

export type QuickCheckDayRowProps = {
  row: DayRowView;
  /** A day taken: its review. */
  onOpen: () => void;
  /** A day ready, or under way: its Quick Check. */
  onStart: () => void;
  testID: string;
};

/**
 * One day on the Quick Check list, as the list's entry (`ProgressEntry`):
 * taken — its day and passage, its title, its capsule and score, opening its
 * review; ready or under way — its label in red and a black Start or
 * Continue; waiting on its study or its date — quiet, with a lock, not pressed.
 */
export function QuickCheckDayRow({ row, onOpen, onStart, testID }: QuickCheckDayRowProps) {
  const theme = useTheme();

  if (row.state === "taken") {
    return (
      <ProgressEntry
        testID={testID}
        label={row.label}
        main={row.title}
        body={
          <View style={styles.score}>
            <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
              <QuickCheckCapsule dots={row.dots} size="small" />
            </View>
            <SFProBody variant="rowDetail" tone="textSupporting">
              {row.score}
            </SFProBody>
          </View>
        }
        onOpen={onOpen}
      />
    );
  }

  if (row.state === "ready" || row.state === "partway") {
    return (
      <ProgressEntry
        testID={testID}
        label={row.label}
        labelTone="accent"
        main={row.title}
        trailing={
          <CompactButton
            testID={`${testID}-start`}
            label={row.action}
            tone="dark"
            onPress={onStart}
          />
        }
        onOpen={onStart}
      />
    );
  }

  return (
    <ProgressEntry
      testID={testID}
      label={row.label}
      main={row.title}
      quiet
      trailing={
        <Lock
          size={iconSize.chevron}
          color={theme.colors.textMuted}
          strokeWidth={theme.icon.strokeWidth}
        />
      }
    />
  );
}

const styles = StyleSheet.create({
  score: { flexDirection: "row", alignItems: "center", gap: space[12] },
});
