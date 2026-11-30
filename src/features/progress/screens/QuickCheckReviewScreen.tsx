import { StyleSheet, View } from "react-native";
import { useSharedValue } from "react-native-reanimated";
import { ArrowLeft, BookOpen, RotateCcw } from "lucide-react-native";

import { QuickCheckScore } from "@/entities/study";
import { usePinAnchors } from "@/hooks/use-pin-anchors";
import { space } from "@/theme";
import { Button } from "@/ui/atoms/Button";
import { HeaderIconButton } from "@/ui/atoms/HeaderIconButton";
import { ScreenHeader } from "@/ui/molecules/ScreenHeader";
import { Skeleton } from "@/ui/molecules/Skeleton";
import { SkeletonLines } from "@/ui/molecules/SkeletonLines";
import { NotFoundScreen } from "@/ui/organisms/NotFoundScreen";
import { PinnedHead } from "@/ui/organisms/PinnedHead";
import { ScreenLoadError } from "@/ui/organisms/ScreenLoadError";
import { ScrollScreen } from "@/ui/organisms/ScrollScreen";
import { useHideTabBar } from "@/ui/organisms/tab-bar/tab-bar-accessory";
import { QuickCheckDayBody } from "../components/QuickCheckDayBody";
import { PlanFolio } from "../components/PlanFolio";
import { useQuickCheckReview } from "../hooks/use-quick-check-review";

/**
 * One day's Quick Check, from the Quick Check list: its plan, small, then
 * the day — its passage as the section's label, its title, its score — and
 * every question set as Day complete sets them, its label and score
 * held at the top as it scrolls. One way on, in the dock: retake it. The tab
 * bar steps away for it.
 */
export function QuickCheckReviewScreen() {
  const view = useQuickCheckReview();
  const scrolled = useSharedValue(0);
  // The day's score joins its label as the page scrolls.
  const pin = usePinAnchors(1);
  useHideTabBar(true);

  if (view.error) {
    return (
      <ScreenLoadError
        testID="quick-check-review-load-error"
        title="Couldn't load this Quick Check"
        onRetry={view.retry}
        leave={{ label: "Back", onPress: view.back }}
      />
    );
  }
  if (view.missing) {
    return (
      <NotFoundScreen
        testID="quick-check-review-not-found"
        title="This Quick Check isn't here"
        message="It may belong to a plan that's been reset."
        actionLabel="Back"
        onAction={view.back}
      />
    );
  }

  return (
    <ScrollScreen
      testID="quick-check-review-screen"
      header={
        <ScreenHeader
          testID="quick-check-review-header"
          title={view.title}
          left={
            <HeaderIconButton
              testID="quick-check-review-back-button"
              icon={ArrowLeft}
              accessibilityLabel="Back"
              onPress={view.back}
            />
          }
        />
      }
      onScroll={(y) => scrolled.set(y)}
      overlay={
        view.head && view.review ? (
          <PinnedHead
            testID="quick-check-review-day-pinned"
            scrolled={scrolled}
            anchors={pin.anchors}
            title={view.head.label}
            joins={[
              <QuickCheckScore
                key="score"
                testID="quick-check-review-day-pinned"
                score={view.review.score}
                dots={view.review.dots}
              />,
            ]}
          />
        ) : null
      }
      {...(view.dock && {
        footer: (
          <Button
            testID="quick-check-review-dock-button"
            label={view.dock.label}
            icon={view.dock.kind === "open" ? BookOpen : RotateCcw}
            disabled={view.busy}
            onPress={() => void view.act()}
          />
        ),
      })}
    >
      {view.loading || !view.head || !view.folio ? (
        <Skeleton testID="quick-check-review-pending" style={styles.page}>
          <SkeletonLines count={2} />
          <SkeletonLines count={4} />
        </Skeleton>
      ) : (
        <View onLayout={pin.on.container} style={styles.page}>
          <PlanFolio
            width={FOLIO_ARTWORK}
            testID="quick-check-review-folio"
            title={view.folio.title}
            thumbnailUrl={view.folio.thumbnailUrl}
          />
          <QuickCheckDayBody
            head={view.head}
            standing={view.standing}
            review={view.review}
            onRetry={view.retryReview}
            pin={pin.on}
          />
        </View>
      )}
    </ScrollScreen>
  );
}

/** The folio's artwork: 44pt tall at its 16:9. */
const FOLIO_ARTWORK = Math.round((44 * 16) / 9);

const styles = StyleSheet.create({
  page: { gap: space[24] },
});
