import { useContext, useState } from "react";
import {
  runOnJS,
  useAnimatedReaction,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";
import { SafeAreaInsetsContext } from "react-native-safe-area-context";

import { useReduceMotion } from "@/core/accessibility/use-reduce-motion";
import { motion } from "@/theme";
import { PAGE_INSET } from "@/ui/organisms/Screen";
import {
  PARALLAX,
  getArtworkLift,
  getArtworkRect,
  getArtworkStretch,
  getBarProgress,
  getBarWordsOpacity,
  getFlightRect,
  getCollapse,
  getHeadOpacity,
  getMastheadOpacity,
} from "../logic/study-scroll";
import { useStudyGeometry } from "./use-study-geometry";

/** The plan bar's row, below the status bar, and its thumbnail — 16:9, its corners a little round. */
export const BAR_ROW_HEIGHT = 60;
export const BAR_THUMB = { width: 64, height: 36, radius: 8 };
/** The featured artwork's corners, which the flight eases into the thumbnail's. */
const ARTWORK_RADIUS = 16;

/**
 * Home's featured study answering the scroll (`logic/study-scroll`): the
 * artwork held back a little and stretching when pulled down; the words
 * and Continue collapsing up into the bar with the gesture, fading; the
 * masthead gone by the time the study's double rule reaches it; and the
 * white plan bar coming in, the artwork flying up into its thumbnail — its
 * words and button only once the double rule reaches the screen's top — easing in and out — on a
 * soft spring behind the scroll (`motion.follow`), so a hard flick never
 * whips it into or out of the bar. Let go
 * anywhere and the page coasts to rest on iOS's own momentum — it never
 * snaps, so it never rushes. Under Reduce
 * Motion nothing moves but the page: no parallax, stretch or flight — the bar
 * simply fades in.
 *
 * Give the scroll view `onScroll`; the study its `artwork` and `words` (each a ref, a
 * measure-on-layout and a style); the masthead `mastheadStyle`; the bar
 * `barStyle`, `barThumbStyle` and `barTouchable`; the flying copy `flightStyle`.
 */
export function useStudyScroll() {
  const insetTop = useContext(SafeAreaInsetsContext)?.top ?? 0;
  const reduceMotion = useReduceMotion();
  const parallax = reduceMotion ? 0 : PARALLAX;
  const [barTouchable, setBarTouchable] = useState(false);
  const scrolled = useSharedValue(0);
  // Whether a finger's on the page, dragging it.
  const pulling = useSharedValue(false);
  const barBottom = insetTop + BAR_ROW_HEIGHT;
  const measured = useStudyGeometry({ scrolled, parallax, barBottom });
  const { geometry, measureAll } = measured;
  const { artworkRef, headRef, wordsRef, continueRef, mastheadRef } = measured.refs;
  const thumb = {
    x: PAGE_INSET,
    y: insetTop + (BAR_ROW_HEIGHT - BAR_THUMB.height) / 2,
    width: BAR_THUMB.width,
    height: BAR_THUMB.height,
  };

  const onScroll = useAnimatedScrollHandler({
    onScroll: (event) => {
      scrolled.value = event.contentOffset.y;
    },
    // Measured afresh as a drag begins — before the page has moved — so nothing that shifted
    // it after mount (the launch's 16pt rise, a skeleton's hand-over) puts the flying copy out
    // of place. Not while pulled past the top, when the artwork's grown.
    onBeginDrag: (event) => {
      pulling.value = true;
      if (event.contentOffset.y >= 0) runOnJS(measureAll)();
    },
    onEndDrag: () => {
      pulling.value = false;
    },
  });

  // The artwork stretches only while a finger pulls the page down past its top — never with the
  // page's own bounce, so arriving at the top never pops it. Let go, it eases back on the
  // flight's soft spring.
  const stretch = useSharedValue(1);
  useAnimatedReaction(
    () => (pulling.value ? getArtworkStretch(scrolled.value, geometry) : 1),
    (target) => {
      stretch.value = pulling.value ? target : withSpring(1, motion.follow);
    },
    [geometry],
  );

  // Crosses into React only when the bar starts or stops taking taps.
  // The flight follows the scroll on a soft spring (`motion.follow`), not frame for frame: a slow
  // drag keeps it close; a hard flick lets the page arrive first and the artwork glide in after.
  // The artwork, its flying copy and the bar all read this one value, so the hand-off stays true.
  // Under Reduce Motion there's no flight: it simply follows.
  const flight = useSharedValue(0);
  useAnimatedReaction(
    () => getBarProgress(scrolled.value, geometry, parallax),
    (target) => {
      flight.value = reduceMotion ? target : withSpring(target, motion.follow);
    },
    [geometry, parallax, reduceMotion],
  );

  useAnimatedReaction(
    () => flight.value >= 0.5,
    (touchable, previous) => {
      if (touchable !== previous) runOnJS(setBarTouchable)(touchable);
    },
    [geometry, parallax],
  );

  const artworkStyle = useAnimatedStyle(() => {
    const progress = reduceMotion ? 0 : flight.value;
    return {
      // Hidden while its copy flies; a layer held back as it goes; grown from its foot when pulled down.
      opacity: progress > 0 ? 0 : 1,
      transform: [
        { translateY: getArtworkLift(scrolled.value, parallax) },
        { scale: reduceMotion ? 1 : stretch.value },
      ],
    };
  });
  // The words, then Continue, fading as they near the bar, moving with the page.
  const wordsStyle = useAnimatedStyle(() => ({
    opacity: getCollapse(scrolled.value, geometry.wordsTop, geometry),
  }));
  // The head — its rules and labels — dissolving with the words, and giving way to the artwork pulled down.
  const headStyle = useAnimatedStyle(() => ({
    opacity: getHeadOpacity(scrolled.value, geometry, reduceMotion ? 1 : stretch.value),
  }));
  const continueStyle = useAnimatedStyle(() => ({
    opacity: getCollapse(scrolled.value, geometry.continueTop, geometry),
  }));
  // The wordmark and date, gone by the time the study's double rule reaches them.
  const mastheadStyle = useAnimatedStyle(() => ({
    opacity: getMastheadOpacity(scrolled.value, geometry),
  }));
  const barStyle = useAnimatedStyle(() => ({
    opacity: flight.value,
  }));
  // The bar's words and button: only once the double rule has reached the top of the screen.
  const barWordsStyle = useAnimatedStyle(() => ({
    opacity: getBarWordsOpacity(scrolled.value, geometry, parallax),
  }));
  const barThumbStyle = useAnimatedStyle(() => ({
    opacity: reduceMotion || flight.value >= 1 ? 1 : 0,
  }));
  const flightStyle = useAnimatedStyle(() => {
    const progress = flight.value;
    const rect = getFlightRect(progress, getArtworkRect(scrolled.value, geometry, parallax), thumb);
    return {
      left: rect.x,
      top: rect.y,
      width: rect.width,
      height: rect.height,
      borderRadius: ARTWORK_RADIUS + (BAR_THUMB.radius - ARTWORK_RADIUS) * progress,
      opacity: !reduceMotion && progress > 0 && progress < 1 ? 1 : 0,
    };
  });

  return {
    insetTop,
    onScroll,
    /** How far the page is scrolled, on the UI thread: for what plays as it comes into view. */
    scrolled,
    /** For `FeaturedStudy`: its artwork and its words, each measured and moved. */
    artworkRef,
    onArtworkLayout: measured.measureArtwork,
    artworkStyle,
    wordsRef,
    onWordsLayout: measured.measureWords,
    wordsStyle,
    /** Its head — the double rule and its labels — measured and moved. */
    head: { ref: headRef, onLayout: measured.measureHead, style: headStyle },
    continueRef,
    onContinueLayout: measured.measureContinue,
    continueStyle,
    /** For the masthead: measured where it sits, and gone as the double rule reaches it. */
    mastheadRef,
    onMastheadLayout: measured.measureMasthead,
    mastheadStyle,
    barStyle,
    barWordsStyle,
    barThumbStyle,
    barTouchable,
    flightStyle,
  };
}
