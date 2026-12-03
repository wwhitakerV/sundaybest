import { useRef } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { useIsFocused } from "expo-router";
import { ArrowLeft } from "lucide-react-native";

import { space } from "@/theme";
import { HeaderIconButton } from "@/ui/atoms/HeaderIconButton";
import { ScreenHeader } from "@/ui/molecules/ScreenHeader";
import { SkeletonHandoff } from "@/ui/molecules/SkeletonHandoff";
import { NotFoundScreen } from "@/ui/organisms/NotFoundScreen";
import { PAGE_INSET } from "@/ui/organisms/Screen";
import { ScreenLoadError } from "@/ui/organisms/ScreenLoadError";
import { ScrollScreen } from "@/ui/organisms/ScrollScreen";
import { DayBar } from "@/ui/organisms/tab-bar/DayBar";
import { useHideTabBar } from "@/ui/organisms/tab-bar/tab-bar-accessory";
import { DayShown } from "../components/DayShown";
import { DayStepList } from "../components/DayStepList";
import { PlanAboutSheet } from "../components/PlanAboutSheet";
import { SermonHeaderThumb } from "../components/SermonHeaderThumb";
import { PlanOverviewPending } from "../components/PlanOverviewPending";
import { usePlanOverview } from "../hooks/use-plan-overview";
import { useStageFit } from "../hooks/use-stage-fit";

/** Between the day's words and its stages. */
const STAGES_GAP = space[32];

type FoundView = Extract<ReturnType<typeof usePlanOverview>, { found: true }>;

/**
 * Plan Detail: the plan's days, one at a time. Under the app's header —
 * Back, the day and its state centred, and the sermon's artwork at the right
 * (`SermonHeaderThumb`), opening About this plan, the plan's home — the day
 * shown: its title, summary and minutes; then its stages, each a card that
 * opens it (`DayStepList`), sized to fit
 * the screen (`useStageFit`). The tab bar steps away: in the dock, the plan's
 * days drawn as the tab bar is (`DayBar`), its navigation.
 */
export function PlanOverviewScreen() {
  const view = usePlanOverview();
  // The page runs to the dock: the days take the tab bar's place — already, if it's laid under
  // Plan complete, so it's simply there as that closes.
  useHideTabBar(true, { evenUnseen: view.laidUnder });

  // While the plan loads, its skeleton; then whatever came — handed over without a snap.
  return (
    <SkeletonHandoff
      testID="plan-overview-handoff"
      fill
      pending={!view.found && view.loading}
      skeleton={<PlanOverviewPending onBack={view.goBack} />}
    >
      {renderPage()}
    </SkeletonHandoff>
  );

  function renderPage() {
    if (!view.found && view.error) {
      return (
        <ScreenLoadError
          testID="plan-overview-load-error"
          title="Couldn't load this plan"
          onRetry={view.retry}
          leave={{ label: "Back", onPress: view.goBack }}
        />
      );
    }

    if (!view.found) {
      return (
        <NotFoundScreen
          testID="plan-overview-not-found"
          title="This plan isn't here"
          message="It may have been removed, or the link is out of date."
          actionLabel="Back"
          onAction={view.goBack}
        />
      );
    }

    return <PlanPage view={view} />;
  }
}

/** The plan, found: its header, the day shown, and the days in the dock; the sermon in About this plan. */
function PlanPage({ view }: { view: FoundView }) {
  // The days rise in as the tab bar does when the page is shown, and drop when it's covered or left.
  const isFocused = useIsFocused();
  const { selected } = view;
  const stageFit = useStageFit(selected?.steps.length ?? 0, STAGES_GAP, selected?.day.id ?? "");
  const stagesScroll = useRef<ScrollView>(null);

  return (
    <ScrollScreen
      testID="plan-overview-screen"
      fixed
      header={
        <ScreenHeader
          testID="plan-overview"
          title={selected?.headerTitle.title ?? ""}
          titleTone="text"
          {...(selected?.headerTitle.accent && { titleAccent: selected.headerTitle.accent })}
          left={
            <HeaderIconButton
              testID="plan-overview-back-button"
              icon={ArrowLeft}
              accessibilityLabel="Back"
              onPress={view.goBack}
            />
          }
          right={
            <SermonHeaderThumb
              testID="plan-overview-sermon-thumb"
              thumbnailUrl={view.sermon.thumbnailUrl}
              onPress={view.aboutSheet.show}
            />
          }
        />
      }
      footer={
        <DayBar
          testID="plan-overview-day"
          slots={view.dayPills}
          selected={view.selectedNumber}
          onSelect={view.pickDay}
          shown={isFocused || view.laidUnder}
        />
      }
      overlay={
        view.about && (
          <PlanAboutSheet
            visible={view.aboutSheet.open}
            onClose={view.aboutSheet.close}
            sermon={view.sermon}
            actions={view.aboutSheet.actions}
            onReset={view.aboutSheet.reset}
            onShare={view.aboutSheet.share}
            about={view.about}
          />
        )
      }
    >
      <View style={styles.page} onLayout={stageFit.onPageLayout}>
        {selected && (
          <>
            {/* Measured as one block, so the fit gives the stages what it leaves. */}
            <View onLayout={stageFit.onBlockLayout}>
              <DayShown
                title={selected.day.reading.title}
                summary={selected.summary}
                meta={selected.meta}
                fit={stageFit.fit}
              />
            </View>
            {/* The stages fit the screen; only at larger text sizes do they scroll, on their own. */}
            <ScrollView
              ref={stagesScroll}
              testID="plan-overview-steps-scroll"
              style={styles.steps}
              contentContainerStyle={styles.stepsContent}
              scrollEnabled={stageFit.scrolls}
              showsVerticalScrollIndicator={false}
            >
              <DayStepList
                contentKey={selected.day.id}
                steps={selected.steps}
                fit={stageFit.fit}
                extra={stageFit.extra}
                onOpenStep={view.openStep}
                onStageMeasure={stageFit.onStageMeasure}
                {...(stageFit.scrolls && {
                  onCurrentLayout: (y: number) =>
                    stagesScroll.current?.scrollTo({ y, animated: false }),
                })}
                testIDPrefix="plan-overview-step"
              />
            </ScrollView>
          </>
        )}
      </View>
    </ScrollScreen>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, gap: STAGES_GAP },
  // Out to the screen's edges, its content back in at the page's inset: a scroll view clips what
  // it holds, and the stage you're on has its paint bleed in from the screen's edge.
  steps: { flex: 1, marginHorizontal: -PAGE_INSET },
  stepsContent: { paddingHorizontal: PAGE_INSET },
});
