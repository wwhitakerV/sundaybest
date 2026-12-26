import { useRef, type ReactNode, type RefObject } from "react";
import {
  ScrollView,
  StyleSheet,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type ScrollViewProps,
  type StyleProp,
  type ViewStyle,
} from "react-native";

import { useScrollToEnd } from "@/hooks/use-scroll-to-end";
import { SCROLL_INSET, ScrollFrame, useFrameClearance, type ScrollFrameProps } from "./ScrollFrame";
import { useScrollToTopTarget } from "./status-bar/scroll-to-top";

/** How often a scroll reports its position: once a frame. */
const SCROLL_THROTTLE_MS = 16;

type ScrollOptions = {
  /** Layout extras for the scroll's content (room at its foot). Never its sides. */
  contentStyle?: StyleProp<ViewStyle>;
  /** Taps on a button while the keyboard's up go to the button. */
  keyboardShouldPersistTaps?: "always" | "never" | "handled";
  /** The keyboard lifts what it would cover (answer boxes). */
  automaticallyAdjustKeyboardInsets?: boolean;
  /** Dragging the page puts the keyboard away (`on-drag`), for a page with a field on the keyboard. */
  keyboardDismissMode?: "none" | "on-drag" | "interactive";
  /** How far down it's scrolled, as it scrolls — for a page whose header changes with it. */
  onScroll?: (y: number) => void;
  /** Told as a finger starts and stops moving it, and as it coasts (`useScrolling`'s handlers). */
  scrollMotion?: Pick<
    ScrollViewProps,
    "onScrollBeginDrag" | "onScrollEndDrag" | "onMomentumScrollBegin" | "onMomentumScrollEnd"
  >;
  /** It can't be scrolled yet: a page holding still until its opening's done (Day complete). */
  locked?: boolean;
  /** Its scroller, for a page that scrolls itself to one of its parts (Day complete's review). */
  scrollRef?: RefObject<ScrollView | null>;
  /**
   * The page fits the screen and never scrolls (Progress): its content fills
   * the space between the frame's ends, for a part of it to take what's left.
   */
  fixed?: boolean;
};

export type ScrollScreenProps = Omit<ScrollFrameProps, "children"> &
  ScrollOptions & {
    /** What scrolls. */
    children: ReactNode;
  };

/**
 * A page that scrolls under a floating header and dock, built as iOS's are:
 * the scroll view runs the screen's full width and height — so whatever
 * springs, glows or casts a shadow near its sides is never clipped, and what
 * scrolls dissolves under both ends — and the page inset (`PAGE_INSET`) sits
 * inside it, on its content and on the header, so they line up
 * (`ScrollFrame`). A screen passes its parts, never their spacing. A long
 * list of items: `ListScreen`.
 */
export function ScrollScreen({
  children,
  contentStyle,
  keyboardShouldPersistTaps,
  automaticallyAdjustKeyboardInsets,
  keyboardDismissMode,
  onScroll,
  scrollMotion,
  locked,
  scrollRef,
  fixed,
  ...frame
}: ScrollScreenProps) {
  return (
    <ScrollFrame {...frame}>
      <FrameScroll
        testID={frame.testID}
        {...(contentStyle && { contentStyle })}
        {...(keyboardShouldPersistTaps && { keyboardShouldPersistTaps })}
        {...(automaticallyAdjustKeyboardInsets && { automaticallyAdjustKeyboardInsets })}
        {...(keyboardDismissMode && { keyboardDismissMode })}
        {...(onScroll && { onScroll })}
        {...(scrollMotion && { scrollMotion })}
        {...(locked && { locked })}
        {...(scrollRef && { scrollRef })}
        {...(fixed && { fixed })}
      >
        {children}
      </FrameScroll>
    </ScrollFrame>
  );
}

/**
 * The scroll itself, its content resting clear of the frame's header, dock,
 * and fades. When a verdict comes up (`feedback`), it scrolls all the way
 * down, so the answer it's about is never left behind the panel.
 *
 * `ScrollScreen` is the way to a page. On its own, inside a `ScrollFrame`,
 * it's for two pages kept in one frame, each holding its own place (New Plan).
 */
export function FrameScroll({
  testID,
  children,
  contentStyle,
  keyboardShouldPersistTaps,
  automaticallyAdjustKeyboardInsets,
  keyboardDismissMode,
  onScroll,
  scrollMotion,
  locked = false,
  scrollRef,
  fixed = false,
}: ScrollOptions & { testID: string; children: ReactNode }) {
  const clearance = useFrameClearance();
  const own = useRef<ScrollView>(null);
  const scroll = scrollRef ?? own;
  useScrollToEnd(scroll, clearance.verdict ? clearance.bottom : null);
  // A tap on the status bar scrolls the page up, as iOS's does.
  useScrollToTopTarget(() => scroll.current?.scrollTo({ y: 0, animated: true }));

  if (fixed) {
    // A page that never scrolls is no scroller: a scroll view's content has no height limit,
    // so a part meant to take what's left (a list that scrolls on its own) would grow past the
    // screen with everything in it, and never scroll. A plain view holds it to the screen.
    return (
      <View testID={`${testID}-scroll`} style={[styles.scroll, SCROLL_INSET, contentStyle]}>
        <View testID={`${testID}-top-clearance`} style={{ height: clearance.top }} />
        {children}
        <View testID={`${testID}-bottom-clearance`} style={{ height: clearance.bottom }} />
      </View>
    );
  }

  return (
    <ScrollView
      ref={scroll}
      testID={`${testID}-scroll`}
      style={styles.scroll}
      contentContainerStyle={[SCROLL_INSET, contentStyle]}
      showsVerticalScrollIndicator={false}
      {...(locked && { scrollEnabled: false })}
      {...scrollMotion}
      {...(keyboardShouldPersistTaps && { keyboardShouldPersistTaps })}
      {...(automaticallyAdjustKeyboardInsets && { automaticallyAdjustKeyboardInsets })}
      {...(keyboardDismissMode && { keyboardDismissMode })}
      {...(onScroll && {
        scrollEventThrottle: SCROLL_THROTTLE_MS,
        onScroll: (event: NativeSyntheticEvent<NativeScrollEvent>) =>
          onScroll(event.nativeEvent.contentOffset.y),
      })}
    >
      <View testID={`${testID}-top-clearance`} style={{ height: clearance.top }} />
      {children}
      <View testID={`${testID}-bottom-clearance`} style={{ height: clearance.bottom }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1 },
});
