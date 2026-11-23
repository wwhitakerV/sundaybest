import { useMemo } from "react";
import { PanResponder, View, useWindowDimensions } from "react-native";
import Animated, {
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from "react-native-reanimated";

import { useReduceMotion } from "@/core/accessibility/use-reduce-motion";
import { motion, space } from "@/theme";
import type { DayTileLook } from "@/ui/molecules/DayTile";
import { DayTileRow } from "@/ui/molecules/DayTileRow";
import { PAGE_INSET } from "@/ui/organisms/Screen";

/** The week's tiles: a little shorter than Plan Detail's, so the week sits lighter. */
export const WEEK_TILE_HEIGHT = 72;
/** Up a little toward the title, so the week reads as part of the head. */
const LIFT = space[6];
/** How far a swipe goes before it changes the week. */
const SWIPE = 56;
/** A sideways move this long, and longer than it is tall, is a swipe, not a tap. */
const SWIPE_START = 10;
/** How long the week takes to slide out, and the next in. */
const SLIDE_MS = 220;

export type WeekStripProps = {
  tiles: readonly { date: string; look: DayTileLook }[];
  selected: string;
  onSelect: (date: string) => void;
  canGoBack: boolean;
  canGoForward: boolean;
  onPrevious: () => void;
  onNext: () => void;
};

/**
 * The week's seven days as a row of day tiles (`DayTileRow`), fitted across
 * the page, the day picked outlined — one outline that springs to each day
 * picked. Swiped right it goes back a week, left it comes
 * forward, sliding with the finger; it stops at this week and at the first.
 */
export function WeekStrip({
  tiles,
  selected,
  onSelect,
  canGoBack,
  canGoForward,
  onPrevious,
  onNext,
}: WeekStripProps) {
  const reduceMotion = useReduceMotion();
  const { width } = useWindowDimensions();
  const rowWidth = width - PAGE_INSET * 2;
  const slide = useSharedValue(0);
  const slideStyle = useAnimatedStyle(() => ({ transform: [{ translateX: slide.get() }] }));
  const pan = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_event, { dx, dy }) =>
          Math.abs(dx) > SWIPE_START && Math.abs(dx) > Math.abs(dy),
        onPanResponderMove: (_event, { dx }) => {
          // Past an end it barely moves: there's no week there.
          const blocked = (dx > 0 && !canGoBack) || (dx < 0 && !canGoForward);
          if (!reduceMotion) slide.set(blocked ? dx / 6 : dx);
        },
        onPanResponderRelease: (_event, { dx }) => {
          const back = dx > SWIPE && canGoBack;
          const forward = dx < -SWIPE && canGoForward;
          if (!back && !forward) {
            slide.set(withSpring(0, motion.slide));
            return;
          }
          const change = back ? onPrevious : onNext;
          if (reduceMotion) {
            change();
            return;
          }
          const out = back ? rowWidth : -rowWidth;
          slide.set(
            withTiming(out, { duration: SLIDE_MS }, (finished) => {
              if (!finished) return;
              runOnJS(change)();
              slide.set(-out);
              slide.set(withTiming(0, { duration: SLIDE_MS }));
            }),
          );
        },
        onPanResponderTerminate: () => slide.set(withSpring(0, motion.slide)),
      }),
    [canGoBack, canGoForward, onPrevious, onNext, reduceMotion, rowWidth, slide],
  );

  return (
    <View testID="progress-week-strip" style={{ marginTop: -LIFT }} {...pan.panHandlers}>
      <Animated.View style={slideStyle}>
        <DayTileRow
          testID="progress-week-strip-days"
          tiles={tiles.map((tile) => ({
            key: tile.date,
            look: tile.look,
            testID: `progress-day-${tile.date}`,
          }))}
          selected={selected}
          onSelect={onSelect}
          width={rowWidth}
          tileHeight={WEEK_TILE_HEIGHT}
        />
      </Animated.View>
    </View>
  );
}
