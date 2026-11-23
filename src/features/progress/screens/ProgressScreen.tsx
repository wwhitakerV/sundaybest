import { useContext } from "react";
import { StyleSheet, View } from "react-native";
import { SafeAreaInsetsContext } from "react-native-safe-area-context";

import { space } from "@/theme";
import { SkeletonHandoff } from "@/ui/molecules/SkeletonHandoff";
import { getFootAboveTabBar } from "@/ui/organisms/frame-edges";
import { ScreenLoadError } from "@/ui/organisms/ScreenLoadError";
import { ScrollScreen } from "@/ui/organisms/ScrollScreen";
import { SFProBody } from "@/ui/typography/SFProBody";
import { SFProTitle } from "@/ui/typography/SFProTitle";
import { PlanFeature } from "../components/PlanFeature";
import { ProgressRows } from "../components/ProgressRows";
import { WeekSkeleton } from "../components/WeekSkeleton";
import { useProgressView } from "../hooks/use-progress-view";

/**
 * Progress, a personal journal worth coming back to: its title and what it
 * is; the plan featured on a light card — its dates, title and church, and
 * SundayBest's plan object, its edge lit red as far as the plan's done
 * (`PlanFeature`) — and under it what the reader has gathered in all. It fits
 * the screen and never scrolls; the rows end 24pt above the tab bar.
 */
/** Between the rows and the floating tab bar, as on every Settings page. */
const TAB_BAR_GAP = space[24];

export function ProgressScreen() {
  const view = useProgressView();
  const insetBottom = useContext(SafeAreaInsetsContext)?.bottom ?? 0;

  if (view.error) {
    return (
      <ScreenLoadError
        testID="progress-load-error"
        title="Couldn't load Progress"
        onRetry={view.retry}
      />
    );
  }

  return (
    <ScrollScreen
      testID="progress-screen"
      fixed
      contentStyle={{ paddingBottom: getFootAboveTabBar(insetBottom, TAB_BAR_GAP) }}
    >
      <SkeletonHandoff
        testID="progress-handoff"
        fill
        pending={view.loading}
        skeleton={<WeekSkeleton testID="progress-content-pending" />}
      >
        <View style={styles.page}>
          <View style={styles.lead}>
            <SFProTitle variant="screen" accessibilityRole="header">
              Progress.
            </SFProTitle>
            <SFProBody variant="bodyLoose" tone="textSupporting">
              Your time in the Word, remembered.
            </SFProBody>
          </View>
          {view.feature && <PlanFeature feature={view.feature} onExplore={view.explore} />}
          {view.rows && <ProgressRows {...view.rows} />}
        </View>
      </SkeletonHandoff>
    </ScrollScreen>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, gap: space[24] },
  lead: { gap: space[6] },
});
