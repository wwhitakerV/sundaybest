import type { ReactNode } from "react";
import { StyleSheet, View, type LayoutChangeEvent } from "react-native";

import { space } from "@/theme";
import { Divider } from "@/ui/atoms/Divider";
import { MonoLabel } from "@/ui/typography/MonoLabel";

export type RuledSectionProps = {
  /** Its name, in tracked capitals ("THE PASSAGE"). */
  title: string;
  children: ReactNode;
  /** Where it's laid out: for a page that scrolls itself to it. */
  onLayout?: (event: LayoutChangeEvent) => void;
  /** Where its heading and what it holds are laid out in it: for a heading held as it scrolls (`PinnedHead`). */
  onHeadLayout?: (event: LayoutChangeEvent) => void;
  onBodyLayout?: (event: LayoutChangeEvent) => void;
  testID: string;
};

/**
 * A section of a page set as a magazine's: a hairline across, its name in
 * tracked capitals under it, then what it holds — so a run of them reads as
 * one editorial page (Day complete's review).
 */
export function RuledSection({
  title,
  children,
  onLayout,
  onHeadLayout,
  onBodyLayout,
  testID,
}: RuledSectionProps) {
  return (
    <View testID={testID} style={styles.section} {...(onLayout && { onLayout })}>
      <Divider testID={`${testID}-rule`} />
      <MonoLabel
        testID={`${testID}-head`}
        variant="labelTracked"
        tone="textSupporting"
        accessibilityRole="header"
        {...(onHeadLayout && { onLayout: onHeadLayout })}
      >
        {title}
      </MonoLabel>
      <View
        testID={`${testID}-body`}
        style={styles.body}
        {...(onBodyLayout && { onLayout: onBodyLayout })}
      >
        {children}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: space[12] },
  body: { gap: space[16] },
});
