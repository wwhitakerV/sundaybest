import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";

import { space } from "@/theme";
import { Divider } from "@/ui/atoms/Divider";
import { MonoLabel } from "@/ui/typography/MonoLabel";

export type PlanChoiceProps = {
  /** Its name, in tracked capitals ("LENGTH"). */
  title: string;
  /** Opposite its name: what's chosen, or the switch that chooses it. */
  aside: ReactNode;
  children: ReactNode;
  testID: string;
};

/** Something to settle about the plan before it's made, set as a page's section: a rule, its name in ink, what's chosen. */
export function PlanChoice({ title, aside, children, testID }: PlanChoiceProps) {
  return (
    <View testID={testID} style={styles.choice}>
      <Divider />
      <View style={styles.head}>
        <MonoLabel variant="labelTracked" tone="text" accessibilityRole="header">
          {title}
        </MonoLabel>
        {aside}
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  choice: { gap: space[12] },
  // What's opposite wraps under the name only where large text needs the room.
  head: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "space-between",
    columnGap: space[12],
    rowGap: space[4],
  },
});
