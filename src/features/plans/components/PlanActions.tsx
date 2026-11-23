import { Pressable, StyleSheet, View } from "react-native";
import { Bell, Sparkles, type LucideIcon } from "lucide-react-native";

import { controlHeight, radius, space, useTheme } from "@/theme";
import { SFProBody } from "@/ui/typography/SFProBody";

/** A pill's icon, at its label's size. */
const ICON_SIZE = 16;

/** One footer pill: its icon, its words, and what it opens. */
type PlanAction = { key: "reminder" | "howMade"; label: string; select: () => void };

export type PlanActionsProps = {
  actions: readonly PlanAction[];
};

function iconFor(key: PlanAction["key"]): LucideIcon {
  switch (key) {
    case "reminder":
      return Bell;
    case "howMade":
      // Settings' own mark for the same page.
      return Sparkles;
  }
}

/**
 * The foot of About this plan, fixed under its content: the plan's pages as
 * fully round buttons sharing the full width — outlined in a faint white on the footer's black, a white icon
 * before the label — the daily reminder saying when it is ("Daily · 7:00
 * AM"), and how plans are made. Each opens its page. Nothing changes as one's
 * pressed.
 */
export function PlanActions({ actions }: PlanActionsProps) {
  const theme = useTheme();
  return (
    <View testID="plan-overview-actions" style={styles.row}>
      {actions.map((action) => {
        const Icon = iconFor(action.key);
        return (
          <Pressable
            key={action.key}
            testID={`plan-overview-action-${action.key}`}
            accessibilityRole="button"
            accessibilityLabel={action.label}
            onPress={action.select}
            style={[styles.pill, { borderColor: theme.colors.onControlPrimaryEdge }]}
          >
            <Icon
              size={ICON_SIZE}
              color={theme.colors.onControlPrimary}
              strokeWidth={theme.icon.strokeWidth}
            />
            <SFProBody variant="label" tone="onControlPrimary" numberOfLines={1}>
              {action.label}
            </SFProBody>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  // The buttons share the row's full width evenly.
  row: { flexDirection: "row", gap: space[8] },
  pill: {
    flex: 1,
    justifyContent: "center",
    height: controlHeight.hitTarget,
    borderRadius: radius.pill,
    borderWidth: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: space[8],
    paddingHorizontal: space[16],
  },
});
