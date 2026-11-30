import { StyleSheet, View } from "react-native";

import { QuickCheckResults, QuickCheckScore, type DayQuickCheck } from "@/entities/study";
import type { PinHandlers } from "@/hooks/use-pin-anchors";
import { space } from "@/theme";
import { Button } from "@/ui/atoms/Button";
import { RuledSection } from "@/ui/molecules/RuledSection";
import { Skeleton } from "@/ui/molecules/Skeleton";
import { SkeletonLines } from "@/ui/molecules/SkeletonLines";
import { SerifTitle } from "@/ui/typography/SerifTitle";
import { SFProBody } from "@/ui/typography/SFProBody";
import type { DayStanding } from "../logic/quick-check-review-page";

export type QuickCheckDayBodyProps = {
  head: { label: string; title: string };
  /** Where the day stands — or that its Quick Check is on its way, or failed to come. */
  standing: DayStanding | "loading" | "error";
  /** The day's Quick Check reviewed, once it's finished. */
  review: DayQuickCheck | null;
  onRetry: () => void;
  /** Where its parts are laid out, for its heading held as the page scrolls (`usePinAnchors`). */
  pin: PinHandlers;
};

/**
 * The picked day's Quick Check, as a section of the page: its day and passage
 * as the section's label, its title in the serif, then its score — the
 * capsule and "8 correct · 2 missed" — and every question reviewed as Day
 * complete reviews it. A day not finished says so, in its place.
 */
export function QuickCheckDayBody({
  head,
  standing,
  review,
  onRetry,
  pin,
}: QuickCheckDayBodyProps) {
  return (
    <RuledSection
      testID="quick-check-review-day"
      title={head.label}
      onLayout={pin.section}
      onHeadLayout={pin.head}
      onBodyLayout={pin.body}
    >
      <SerifTitle variant="feature" testID="quick-check-review-day-title">
        {head.title}
      </SerifTitle>
      {standing === "untaken" ? (
        <Note testID="quick-check-review-not-taken">You haven&apos;t taken this one yet.</Note>
      ) : standing === "partway" ? (
        <Note testID="quick-check-review-partway">
          You&apos;re partway through taking this one again.
        </Note>
      ) : standing === "error" ? (
        <View style={styles.error}>
          <Note testID="quick-check-review-review-error">This Quick Check couldn&apos;t load.</Note>
          <Button
            testID="quick-check-review-review-retry"
            label="Try again"
            variant="soft"
            onPress={onRetry}
          />
        </View>
      ) : review ? (
        <>
          <QuickCheckScore
            testID="quick-check-review-day"
            score={review.score}
            dots={review.dots}
            {...(pin.joins[0] && { onLayout: pin.joins[0] })}
          />
          <QuickCheckResults testID="quick-check-review-results" items={review.review} />
        </>
      ) : (
        <Skeleton testID="quick-check-review-pending" style={styles.pending}>
          <SkeletonLines count={2} />
          <SkeletonLines count={3} />
        </Skeleton>
      )}
    </RuledSection>
  );
}

function Note({ children, testID }: { children: string; testID: string }) {
  return (
    <SFProBody variant="reading" testID={testID}>
      {children}
    </SFProBody>
  );
}

const styles = StyleSheet.create({
  error: { gap: space[16], alignItems: "flex-start" },
  pending: { gap: space[24] },
});
