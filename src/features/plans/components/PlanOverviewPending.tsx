import { StyleSheet } from "react-native";
import { ArrowLeft } from "lucide-react-native";

import { controlHeight, radius, space } from "@/theme";
import { Bone } from "@/ui/atoms/Bone";
import { HeaderIconButton } from "@/ui/atoms/HeaderIconButton";
import { Skeleton } from "@/ui/molecules/Skeleton";
import { SkeletonLines } from "@/ui/molecules/SkeletonLines";
import { ScreenHeader } from "@/ui/molecules/ScreenHeader";
import { ScrollScreen } from "@/ui/organisms/ScrollScreen";

/** A study step's row, with its taste. */
const STEP_HEIGHT = 72;
const STEPS = 5;

export type PlanOverviewPendingProps = {
  onBack: () => void;
};

/**
 * Plan Overview while its plan loads, in the page's own shape under its
 * header and the way back: the day's words, Continue, and its steps.
 */
export function PlanOverviewPending({ onBack }: PlanOverviewPendingProps) {
  return (
    <ScrollScreen
      testID="plan-overview-screen"
      fixed
      header={
        <ScreenHeader
          testID="plan-overview-loading-header"
          title=""
          left={
            <HeaderIconButton
              testID="plan-overview-back-button-loading"
              icon={ArrowLeft}
              accessibilityLabel="Back"
              onPress={onBack}
            />
          }
        />
      }
    >
      <Skeleton testID="plan-overview-content-pending" style={styles.skeleton}>
        <SkeletonLines count={3} />
        <Bone height={controlHeight.button} radius={radius[32]} />
        {Array.from({ length: STEPS }, (_, index) => (
          <Bone key={index} height={STEP_HEIGHT} radius={radius[20]} />
        ))}
      </Skeleton>
    </ScrollScreen>
  );
}

const styles = StyleSheet.create({
  skeleton: { gap: space[24] },
});
