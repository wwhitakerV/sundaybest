import { Children, Fragment, type ReactNode } from "react";
import { StyleSheet, View } from "react-native";

import { space } from "@/theme";
import { Divider } from "@/ui/atoms/Divider";
import { PlanFolio } from "./PlanFolio";

/** A section head's artwork: small beside its name. */
const ARTWORK_WIDTH = 56;

export type PlanSectionProps = {
  title: string;
  thumbnailUrl: string | null;
  /** Its rows, in order: a divider is drawn between each. */
  children: ReactNode;
  testID: string;
};

/**
 * One plan's part of a Progress list, as a magazine's section: a hairline,
 * the plan's folio, then its rows straight on the page, a divider between
 * each — no card.
 */
export function PlanSection({ title, thumbnailUrl, children, testID }: PlanSectionProps) {
  return (
    <View testID={testID} style={styles.section}>
      <Divider />
      <PlanFolio
        testID={`${testID}-folio`}
        title={title}
        thumbnailUrl={thumbnailUrl}
        width={ARTWORK_WIDTH}
      />
      <View>
        {Children.toArray(children).map((row, index) => (
          // The row's own key, as its caller gave it.
          <Fragment key={(row as { key?: string | null }).key ?? index}>
            {index > 0 && <Divider />}
            {row}
          </Fragment>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: space[12] },
});
