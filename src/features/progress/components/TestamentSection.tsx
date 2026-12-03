import type { ReactNode } from "react";
import { StyleSheet, View, type LayoutChangeEvent } from "react-native";

import { space } from "@/theme";
import { Divider } from "@/ui/atoms/Divider";
import { DividedRows } from "./DividedRows";
import { MonoLabel } from "@/ui/typography/MonoLabel";

export type TestamentSectionProps = {
  /** "OLD TESTAMENT". */
  title: string;
  /** Its books, in Bible order: a divider is drawn between each. */
  children: ReactNode;
  /** Where the section, and its heading in it, are laid out — for its heading held as the page scrolls. */
  onLayout?: (event: LayoutChangeEvent) => void;
  onHeadLayout?: (event: LayoutChangeEvent) => void;
  testID: string;
};

/** A Testament's part of The Word's list, as a magazine's section: a hairline, its name, its books. */
export function TestamentSection({
  title,
  children,
  onLayout,
  onHeadLayout,
  testID,
}: TestamentSectionProps) {
  return (
    <View testID={testID} style={styles.section} {...(onLayout && { onLayout })}>
      <Divider />
      <MonoLabel
        variant="labelTracked"
        tone="textSupporting"
        style={styles.caps}
        {...(onHeadLayout && { onLayout: onHeadLayout })}
      >
        {title}
      </MonoLabel>
      <DividedRows>{children}</DividedRows>
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: space[12] },
  caps: { textTransform: "uppercase" },
});
