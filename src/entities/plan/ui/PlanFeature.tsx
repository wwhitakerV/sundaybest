import type { ReactNode, RefObject } from "react";
import {
  StyleSheet,
  View,
  type LayoutChangeEvent,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import Animated, { type AnimatedStyle } from "react-native-reanimated";

import { radius, space, useTheme } from "@/theme";
import { Button } from "@/ui/atoms/Button";
import { DoubleRule } from "@/ui/atoms/DoubleRule";
import { VideoThumbnail } from "@/ui/atoms/VideoThumbnail";
import { MonoLabel } from "@/ui/typography/MonoLabel";
import { SerifTitle } from "@/ui/typography/SerifTitle";
import { SFProBody } from "@/ui/typography/SFProBody";

/** The sermon's artwork: its corners softened, never a card round it. */
export const FEATURE_ARTWORK_RADIUS = radius[16];

/** Its side rules: as thick as the page's own rule they meet. */
const SIDE_RULE = 1;
/**
 * With side rules, how much wider than the page's column it runs each side; its content is set
 * back in by as much, so it keeps the column — only its rules sit out in the margin.
 */
export const FEATURE_SIDE_INSET = space[14];

/** A plan, featured: what it's called, where it stands, and the way on. */
type FeaturedPlan = {
  title: string;
  /** The series its sermon is from, and which part, under its title ("Unshakable · Part II"); none when it names none. */
  series?: string | null;
  /** The church whose sermon it is — none when the sermon doesn't say. */
  church: string | null;
  thumbnailUrl: string | null;
  /** What it is, at the left ("IN PROGRESS"). */
  label: string;
  /** How far, opposite ("DAY 2 OF 7"). */
  standing: string;
  /** Today's study and how long it takes ("Today: Clothed With Power · 9 min"). */
  today: string;
  /** The way on: "Continue Day 2", or "Day 3 tomorrow" while it waits. */
  action: string;
  waiting: boolean;
};

/** One part of it as the page moves it: where it's measured from, and how it moves. */
export type FeaturePart = {
  ref?: RefObject<View | null>;
  /** Its place in the feature, as laid out. */
  onLayout?: (event: LayoutChangeEvent) => void;
  style?: StyleProp<AnimatedStyle<ViewStyle>>;
};

export type PlanFeatureProps = {
  plan: FeaturedPlan;
  onContinue: () => void;
  /** The artwork as the page sets it — held back as it scrolls (Home's). */
  frameArtwork?: (artwork: ReactNode) => ReactNode;
  /** Its content — the artwork and its words, one section — as the page sets it: a link into the plan. */
  frameContent?: (content: ReactNode) => ReactNode;
  words?: FeaturePart;
  /** Continue, and whether it's here to press — not while it's handed over to the tab bar. */
  action?: FeaturePart & { shown?: boolean };
  /** Its head — the double rule and its labels — as the page moves it (Home's dissolves with its words as it scrolls). */
  head?: FeaturePart;
  /**
   * Light rules down its sides, from the double rule's ends to the page's rule after it, this far
   * below its foot — so the two rules and the sides close it as one piece. It runs 14pt out into
   * the page's margin each side, its content keeping the column. They move with its head.
   */
  sides?: { below: number };
  testIDs: { root: string; title: string; standing: string; today: string; action: string };
};

/**
 * A plan featured as a publication would — Home's study under way, and each
 * of Plans' pages: the sermon's 16:9 artwork alone on the white page, no
 * backdrop, wash or overlay; a restrained label with where it stands
 * opposite; the plan's title large in Canela, its church under it; today's
 * study and its minutes quietly in Söhne; and Continue, black and full width,
 * under it all. Each page moves its parts as it scrolls (`words`, `action`).
 *
 * It opens as a newspaper's feature does: a heavy rule over a fine one in
 * ink (`DoubleRule`), and under it its label in the accent (it's the study
 * under way) with where it stands opposite. The page's own rule after it
 * closes it; with `sides`, light rules (`frameRule`) run down from
 * the double rule's ends to meet it, so it reads as one piece.
 *
 * Two sections in one feature, looking as one: its content (the artwork and
 * its words), which the page makes a way into the plan (`frameContent`), and
 * Continue, the way into the day's step. A tap anywhere but Continue opens
 * the plan, and VoiceOver reads each section as one button.
 */
export function PlanFeature({
  plan,
  onContinue,
  frameArtwork,
  frameContent,
  words,
  action,
  head,
  sides,
  testIDs,
}: PlanFeatureProps) {
  const theme = useTheme();
  const artwork = <VideoThumbnail uri={plan.thumbnailUrl} style={styles.artwork} />;
  const actionShown = action?.shown ?? true;
  const content = (
    // As far from its words as the feature's parts are from each other, so the section shows nothing of its own.
    <View style={styles.feature}>
      {frameArtwork ? frameArtwork(artwork) : artwork}
      <FeatureWords plan={plan} words={words} testIDs={testIDs} />
    </View>
  );

  return (
    <View testID={testIDs.root} style={[styles.feature, sides && styles.inset]}>
      {sides && (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.sides,
            { bottom: -sides.below, borderColor: theme.colors.frameRule },
            head?.style,
          ]}
        />
      )}
      <Animated.View onLayout={head?.onLayout} style={head?.style}>
        <View ref={head?.ref} collapsable={false} style={styles.head}>
          <View style={sides && styles.outset}>
            <DoubleRule testID={`${testIDs.root}-rule`} />
          </View>
          <View style={styles.labels}>
            <MonoLabel variant="labelTracked" tone="accent" numberOfLines={1}>
              {plan.label}
            </MonoLabel>
            <MonoLabel
              variant="labelTracked"
              tone="text"
              numberOfLines={1}
              testID={testIDs.standing}
            >
              {plan.standing}
            </MonoLabel>
          </View>
        </View>
      </Animated.View>
      {frameContent ? frameContent(content) : content}

      <Animated.View
        onLayout={action?.onLayout}
        pointerEvents={actionShown ? "auto" : "none"}
        accessibilityElementsHidden={!actionShown}
        style={action?.style}
      >
        <View ref={action?.ref} collapsable={false}>
          <Button
            testID={testIDs.action}
            label={plan.action}
            variant={plan.waiting ? "waiting" : "primary"}
            onPress={onContinue}
          />
        </View>
      </Animated.View>
    </View>
  );
}

/** Its words: its title, series and church, and today's study. */
function FeatureWords({
  plan,
  words,
  testIDs,
}: {
  plan: FeaturedPlan;
  words: FeaturePart | undefined;
  testIDs: PlanFeatureProps["testIDs"];
}) {
  return (
    <Animated.View onLayout={words?.onLayout} style={words?.style}>
      <View ref={words?.ref} collapsable={false} style={styles.words}>
        <View style={styles.titled}>
          <SerifTitle variant="feature" accessibilityRole="header" testID={testIDs.title}>
            {plan.title}
          </SerifTitle>
          {plan.series && (
            <SFProBody variant="rowDetail" tone="textSupporting">
              {plan.series}
            </SFProBody>
          )}
          {plan.church && (
            <SFProBody variant="rowDetail" tone="textSupporting">
              {plan.church}
            </SFProBody>
          )}
        </View>
        <SFProBody variant="rowDetail" tone="textSupporting" testID={testIDs.today}>
          {plan.today}
        </SFProBody>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  feature: { gap: space[20] },
  // Down both its edges from the top, to the page's rule below it (`bottom`, set by the page).
  sides: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    borderLeftWidth: SIDE_RULE,
    borderRightWidth: SIDE_RULE,
  },
  // Out into the page's margin, its content back in the column.
  inset: { marginHorizontal: -FEATURE_SIDE_INSET, paddingHorizontal: FEATURE_SIDE_INSET },
  outset: { marginHorizontal: -FEATURE_SIDE_INSET },
  // The rules, then its labels under them.
  head: { gap: space[12] },
  labels: { flexDirection: "row", justifyContent: "space-between", gap: space[12] },
  artwork: { width: "100%", aspectRatio: 16 / 9, borderRadius: FEATURE_ARTWORK_RADIUS },
  words: { gap: space[12] },
  titled: { gap: space[4] },
});
