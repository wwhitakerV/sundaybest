import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import { Link, type Href } from "expo-router";
import Animated, { type AnimatedStyle } from "react-native-reanimated";
import type { RefObject } from "react";

import { PlanFeature, type FeaturePart } from "@/entities/plan";
import { STUDY_FOOT } from "./home-sections";

type AnimatedViewStyle = StyleProp<AnimatedStyle<ViewStyle>>;

export type FeaturedStudyProps = {
  study: {
    title: string;
    /** The series its sermon is from, under the title ("Unshakable · Part II") — none when it names none. */
    series: string | null;
    /** The sermon's church, under the title — none when the sermon doesn't say. */
    church: string | null;
    thumbnailUrl: string | null;
    /** The label over the title, naming the study under way ("IN PROGRESS"). */
    label: string;
    /** Where it stands, opposite the label ("DAY 2 OF 7"). */
    dayOfTotal: string;
    /** Today's study and how long it takes ("Today: Clothed With Power · 9 min"). */
    today: string;
    /** The way on: "Continue Day 2", or "Day 3 tomorrow" while it waits. */
    action: string;
    waiting: boolean;
  };
  /** The plan, opened from its artwork, pushed as any page is. */
  href: Href;
  onContinue: () => void;
  /** Its artwork and its words: each measured where it sits, and moved with the scroll (`useStudyScroll`). */
  artworkRef: RefObject<View | null>;
  onArtworkLayout: () => void;
  artworkStyle: AnimatedViewStyle;
  wordsRef: RefObject<View | null>;
  onWordsLayout: () => void;
  wordsStyle: AnimatedViewStyle;
  /** Its head — the double rule and its labels — measured, and dissolving with the words. */
  head: FeaturePart;
  continueRef: RefObject<View | null>;
  onContinueLayout: () => void;
  continueStyle: AnimatedViewStyle;
};

/**
 * The study under way, featured on Home (`PlanFeature`, as each of Plans'
 * pages is). Its artwork and words open the plan, pushed as any page is;
 * Continue opens the day's step.
 * As Home scrolls (`useStudyScroll`) the artwork is held back a little, and
 * the words and Continue collapse up into the bar, fading.
 */
export function FeaturedStudy({
  study,
  href,
  onContinue,
  artworkRef,
  onArtworkLayout,
  artworkStyle,
  wordsRef,
  onWordsLayout,
  wordsStyle,
  head,
  continueRef,
  onContinueLayout,
  continueStyle,
}: FeaturedStudyProps) {
  return (
    <PlanFeature
      plan={{ ...study, standing: study.dayOfTotal }}
      onContinue={onContinue}
      frameArtwork={(artwork) => (
        // Held back as it scrolls, grown from its foot when pulled down, hidden while it flies.
        <Animated.View style={[styles.lift, artworkStyle]}>
          <View ref={artworkRef} collapsable={false} onLayout={onArtworkLayout}>
            {artwork}
          </View>
        </Animated.View>
      )}
      frameContent={(content) => (
        // The artwork and its words, one way into the plan: anywhere but Continue opens it.
        <Link href={href} asChild>
          <Pressable
            testID="home-tab-active-plan"
            accessibilityRole="button"
            accessibilityLabel={`${study.title}, ${study.dayOfTotal.toLowerCase()}`}
            accessibilityHint="Opens the plan"
          >
            {content}
          </Pressable>
        </Link>
      )}
      words={{ ref: wordsRef, onLayout: onWordsLayout, style: wordsStyle }}
      head={head}
      // Down to the rule Home sets close under it, closing its frame.
      sides={{ below: STUDY_FOOT }}
      action={{ ref: continueRef, onLayout: onContinueLayout, style: continueStyle }}
      testIDs={{
        root: "home-featured-study",
        title: "home-featured-title",
        standing: "home-featured-day",
        today: "home-featured-today",
        action: "home-tab-continue-button",
      }}
    />
  );
}

const styles = StyleSheet.create({
  // Grown from its foot: pulled down, it reaches up into the room above it.
  lift: { transformOrigin: "bottom" },
});
