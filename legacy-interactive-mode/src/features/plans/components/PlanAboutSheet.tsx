import { ScrollView, StyleSheet } from "react-native";

import { space } from "@/theme";
import { BottomSheet } from "@/ui/organisms/BottomSheet";
import type { PlanAboutLook } from "../logic/plan-about";
import { PlanAbout } from "./PlanAbout";

/** The sheet's share of the screen: most of it, About being long. */
const HEIGHT_RATIO = 0.85;

export type PlanAboutSheetProps = {
  visible: boolean;
  onClose: () => void;
  about: PlanAboutLook;
};

/** About this plan, opened from the board's header: the overview, the Scriptures it names, and its takeaways. */
export function PlanAboutSheet({ visible, onClose, about }: PlanAboutSheetProps) {
  return (
    <BottomSheet
      testID="plan-about-sheet"
      accessibilityLabel="About this plan"
      visible={visible}
      onClose={onClose}
      heightRatio={HEIGHT_RATIO}
    >
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <PlanAbout testID="plan-about-sheet-about" {...about} />
      </ScrollView>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  content: { paddingBottom: space[32] },
});
