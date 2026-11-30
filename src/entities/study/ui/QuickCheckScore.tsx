import { StyleSheet, View, type LayoutChangeEvent } from "react-native";

import { QuickCheckCapsule, type QuickCheckDot } from "./QuickCheckCapsule";
import { space } from "@/theme";
import { SFProBody } from "@/ui/typography/SFProBody";

export type QuickCheckScoreProps = {
  /** "2 correct · 7 missed". */
  score: string;
  /** Each question, in the order asked: right, missed, or never answered. */
  dots: readonly QuickCheckDot[];
  /** Where the row's laid out: for its twin in the held heading. */
  onLayout?: (event: LayoutChangeEvent) => void;
  testID: string;
};

/**
 * A finished Quick Check at a glance, under its section's name: its capsule —
 * a segment a question, in order, green where right, amber where missed, as
 * Progress shows it — and its score in words beside it.
 */
export function QuickCheckScore({ score, dots, onLayout, testID }: QuickCheckScoreProps) {
  return (
    <View testID={`${testID}-row`} style={styles.score} {...(onLayout && { onLayout })}>
      <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <QuickCheckCapsule dots={dots} size="medium" testID={`${testID}-capsule`} />
      </View>
      <SFProBody variant="rowDetail" tone="textSupporting" testID={`${testID}-score`}>
        {score}
      </SFProBody>
    </View>
  );
}

const styles = StyleSheet.create({
  score: { flexDirection: "row", alignItems: "center", gap: space[12] },
});
