import type { ReactNode } from "react";
import { StyleSheet, View, type LayoutChangeEvent } from "react-native";

import { space } from "@/theme";
import { Divider } from "@/ui/atoms/Divider";
import { DividedRows } from "./DividedRows";
import { PlanFolio } from "./PlanFolio";

export type PlanSectionProps = {
  title: string;
  thumbnailUrl: string | null;
  /** No artwork, for a plan that's no longer the reader's. */
  bare?: boolean;
  /** Its rows, in order: a divider is drawn between each. */
  children: ReactNode;
  /** Where the section, and its heading in it, are laid out — for its heading held as the page scrolls. */
  onLayout?: (event: LayoutChangeEvent) => void;
  onHeadLayout?: (event: LayoutChangeEvent) => void;
  testID: string;
};

/**
 * One plan's part of a Progress list, as a magazine's section: a hairline,
 * the plan's folio, then its rows straight on the page, a divider between
 * each — no card.
 */
export function PlanSection({
  title,
  thumbnailUrl,
  bare = false,
  children,
  onLayout,
  onHeadLayout,
  testID,
}: PlanSectionProps) {
  return (
    <View testID={testID} style={styles.section} {...(onLayout && { onLayout })}>
      <Divider />
      <View testID={`${testID}-head`} {...(onHeadLayout && { onLayout: onHeadLayout })}>
        <PlanFolio
          testID={`${testID}-folio`}
          title={title}
          thumbnailUrl={thumbnailUrl}
          bare={bare}
        />
      </View>
      <DividedRows>{children}</DividedRows>
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: space[12] },
});
