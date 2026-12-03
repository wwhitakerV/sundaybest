import { useState, type ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import Animated, { useAnimatedStyle, type SharedValue } from "react-native-reanimated";

import { usePinStage } from "@/hooks/use-pin-stage";
import { space } from "@/theme";
import { MonoLabel } from "@/ui/typography/MonoLabel";
import { SFProBody } from "@/ui/typography/SFProBody";
import { getPinLift } from "@/utils/layout/getPinLift";
import { getPinRange, type PinAnchors } from "@/utils/layout/getPinRange";
import { HeaderBackdrop } from "./HeaderBackdrop";
import { PAGE_INSET } from "./Screen";
import { useFrameClearance } from "./ScrollFrame";

/** Between the heading and the line that joins it, and under that. */
const BAR_GAP = space[8];
const BAR_PAD = space[8];

export type PinnedHeadProps = {
  /** How far down the page has scrolled. */
  scrolled: SharedValue<number>;
  /** Where its section sits down the page (`usePinAnchors`); null until it's laid out. */
  anchors: PinAnchors | null;
  /** The section's heading, as it's set on the page: its words, or drawn as it is there. */
  title: ReactNode;
  /** What the section belongs to, over its heading — its plan — so the reader always knows. */
  overline?: string;
  /**
   * The lines that join it in turn, each once its twin on the page reaches
   * its slot in the bar — drawn exactly as their twins are, so the page's
   * own lines seem to stop and stack. Each keyed by its caller.
   */
  joins: readonly ReactNode[];
  testID: string;
};

/**
 * A section's heading held at the screen's top as its section scrolls by, as
 * iOS's section headers are (`getPinRange`): from the moment the heading
 * reaches the top it's held there, on the page's own top backdrop
 * (`HeaderBackdrop`); each line under it joins in turn as it reaches its
 * slot, stacking; and the section's end pushes it up and away. Drawn over the page, in its
 * frame's `overlay`, exactly where the heading it holds would be — so it
 * reads as the heading itself, stopped. VoiceOver reads the heading where it is.
 */
export function PinnedHead({ scrolled, anchors, title, overline, joins, testID }: PinnedHeadProps) {
  const clearance = useFrameClearance();
  // The name over the heading sits above it in the bar: the heading is held that much lower.
  const [overlineHeight, setOverlineHeight] = useState(0);
  const over = overline === undefined ? 0 : overlineHeight + BAR_GAP;
  const range = anchors
    ? getPinRange({ ...anchors, clearTop: clearance.top + over, gap: BAR_GAP, pad: BAR_PAD })
    : null;
  const held = usePinStage(scrolled, range);
  const releaseAt = range?.releaseAt ?? Number.POSITIVE_INFINITY;
  const lift = useAnimatedStyle(() => ({
    transform: [{ translateY: -getPinLift(scrolled.get(), releaseAt) }],
  }));

  // Measured before it's ever held, so the heading lands on its twin the first time.
  const measure = overline !== undefined && (
    <View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={styles.measure}
    >
      <SFProBody
        testID={`${testID}-overline-measure`}
        variant="rowDetailStrong"
        numberOfLines={1}
        onLayout={(event) => setOverlineHeight(event.nativeEvent.layout.height)}
      >
        {overline}
      </SFProBody>
    </View>
  );

  if (held === 0) return measure || null;
  return (
    <Animated.View
      testID={testID}
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[styles.bar, { paddingTop: clearance.top }, lift]}
    >
      <HeaderBackdrop fade="edge" testID={`${testID}-backdrop`} />
      {overline !== undefined && (
        <SFProBody variant="rowDetailStrong" numberOfLines={1}>
          {overline}
        </SFProBody>
      )}
      {typeof title === "string" ? (
        <MonoLabel variant="labelTracked" tone="textSupporting">
          {title}
        </MonoLabel>
      ) : (
        title
      )}
      {joins.slice(0, held - 1)}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  measure: { position: "absolute", top: 0, left: PAGE_INSET, right: PAGE_INSET, opacity: 0 },
  bar: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    paddingHorizontal: PAGE_INSET,
    paddingBottom: BAR_PAD,
    gap: BAR_GAP,
  },
});
