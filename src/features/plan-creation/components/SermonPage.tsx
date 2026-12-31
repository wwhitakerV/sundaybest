import { StyleSheet, View } from "react-native";

import { space } from "@/theme";
import { FrameScroll } from "@/ui/organisms/ScrollScreen";
import type { useNewPlanFlow } from "../hooks/use-new-plan-flow";
import type { ThumbnailZoom } from "../hooks/use-thumbnail-zoom";
import type { CheckedLink } from "../logic/new-plan-flow";
import { DayCountPicker } from "./DayCountPicker";
import { QuickCheckToggle } from "./QuickCheckToggle";
import { SermonPreview } from "./SermonPreview";

export type SermonPageProps = {
  flow: ReturnType<typeof useNewPlanFlow>;
  checked: CheckedLink;
  /** The thumbnail zoom, landing on this page's artwork. */
  zoom: ThumbnailZoom;
};

/**
 * The sermon tapped, on its own page, set as the plan it's about to become:
 * the sermon straight on the page, then, each under a rule, how long the plan
 * runs and whether it has a Quick Check.
 */
export function SermonPage({ flow, checked: { sermon }, zoom }: SermonPageProps) {
  return (
    <FrameScroll testID="link-preview" contentStyle={styles.content}>
      <View style={styles.page}>
        <SermonPreview
          testID="link-preview-sermon"
          sermon={sermon}
          artRef={zoom.art}
          artStyle={zoom.artStyle}
        />
        <DayCountPicker
          testID="link-preview-days"
          value={flow.state.days}
          onChange={flow.pickDays}
        />
        <QuickCheckToggle
          testID="link-preview-quick-check-toggle"
          value={flow.state.quickCheck}
          onChange={flow.setQuickCheck}
        />
      </View>
    </FrameScroll>
  );
}

const styles = StyleSheet.create({
  content: { paddingBottom: space[16] },
  page: { gap: space[20] },
});
