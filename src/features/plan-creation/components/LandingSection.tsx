import type { ReactNode } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { controlHeight, space } from "@/theme";
import { SFProBody } from "@/ui/typography/SFProBody";

export type LandingSectionProps = {
  title: string;
  /** A quiet action opposite the title (Recent's Clear). */
  action?: { label: string; onPress: () => void; testID: string };
  children: ReactNode;
  testID: string;
};

/** One of New Plan's landing sections: its title in the group-title style, then what it holds. */
export function LandingSection({ title, action, children, testID }: LandingSectionProps) {
  return (
    <View testID={testID} style={styles.section}>
      <View style={styles.head}>
        <SFProBody variant="label" tone="textSupporting" accessibilityRole="header">
          {title}
        </SFProBody>
        {action && (
          <Pressable
            testID={action.testID}
            accessibilityRole="button"
            onPress={action.onPress}
            hitSlop={(controlHeight.hitTarget - LABEL_LINE) / 2}
          >
            <SFProBody variant="label" tone="textSupporting">
              {action.label}
            </SFProBody>
          </Pressable>
        )}
      </View>
      {children}
    </View>
  );
}

/** The label's line, for a 44pt tap on Clear. */
const LABEL_LINE = 20;

const styles = StyleSheet.create({
  section: { gap: space[8] },
  head: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
});
