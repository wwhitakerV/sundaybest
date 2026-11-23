import { useEffect, useState } from "react";
import { StyleSheet, View, useWindowDimensions } from "react-native";
import Animated, {
  FadeIn,
  runOnJS,
  useAnimatedReaction,
  useAnimatedStyle,
  useSharedValue,
  type SharedValue,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { space, useTheme } from "@/theme";
import { Button } from "@/ui/atoms/Button";
import { PAGE_INSET } from "@/ui/organisms/Screen";
import { SerifBody } from "@/ui/typography/SerifBody";
import { useFacultyPages } from "../hooks/use-faculty-pages";
import type { BoardStation } from "../logic/board-stations";
import type { FacultyPage } from "../logic/faculty-pages";
import {
  ZOOM_SCROLL,
  blockAt,
  pageDriftAt,
  pageStrengthAt,
  zoomAt,
  zoomPageIn,
} from "../logic/journey-motion";
import { FacultyPager, PAGER_HEIGHT, TEXT_INSET } from "./FacultyPager";
import { WritingPage, WrittenPage } from "./FacultyPage";

/** How close to the first page counts as arrived at it (steps): it starts writing as the page lands. */
const ARRIVED = 0.03;

/** One page in its place: drifting and fading under the finger. */
function PageInPlace({
  index,
  inside,
  children,
}: {
  index: number;
  inside: SharedValue<number>;
  children: React.ReactNode;
}) {
  const style = useAnimatedStyle(() => {
    const at = Math.max(0, blockAt(inside.value));
    return {
      opacity: pageStrengthAt(index, at),
      transform: [{ translateY: pageDriftAt(index, at) }],
    };
  });
  return <Animated.View style={[styles.inPlace, style]}>{children}</Animated.View>;
}

/** What's still to be measured, out of sight: no word of it ever shows. */
function Measuring({
  needed,
  width,
  onMeasured,
}: {
  needed: readonly string[];
  width: number;
  onMeasured: ReturnType<typeof useFacultyPages>["onMeasured"];
}) {
  return (
    <View
      style={styles.measuring}
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {needed.map((text) => (
        <SerifBody
          key={text}
          variant="standfirst"
          style={{ width }}
          onTextLayout={(event) => onMeasured(text, event)}
        >
          {text}
        </SerifBody>
      ))}
    </View>
  );
}

export type FacultyExperienceProps = {
  station: BoardStation;
  /** Where it's scrolled to (`journey-motion`). */
  inside: SharedValue<number>;
  /** Clearing away by itself, 0–1, before it zooms out. */
  clearing: SharedValue<number>;
  /** Whether a page is being written; how many scrolls have asked it to hurry; and how many pages there are. */
  writing: SharedValue<boolean>;
  skips: SharedValue<number>;
  pageCount: SharedValue<number>;
  /** How far under the screen's top the page clears its header (points). */
  topRoom: number;
  onDone: () => void;
  testID: string;
};

/**
 * A faculty scrolled into, over the whole board, as a printed page: one page of
 * its words at a time, set left, at one size, between a pager above and below.
 * A page's words are never seen before they write themselves in; only sliding
 * back finds them simply there. Done, in the lower pager's place on the last
 * page once it's written, is the only way on.
 */
export function FacultyExperience({
  station,
  inside,
  clearing,
  writing,
  skips,
  pageCount,
  topRoom,
  onDone,
  testID,
}: FacultyExperienceProps) {
  const { colors } = useTheme();
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const foot = Math.max(insets.bottom, space[16]);
  const [roomHeight, setRoomHeight] = useState(0);
  const textWidth = width - TEXT_INSET * 2;
  const { pages, needed, onMeasured } = useFacultyPages(station.blocks, roomHeight);
  const count = pages?.length ?? 0;
  const last = count - 1;

  const [furthest, setFurthest] = useState(-1);
  const [current, setCurrent] = useState(0);
  const [hurry, setHurry] = useState(false);
  const [isWriting, setIsWriting] = useState(false);
  const ready = useSharedValue(false);
  useEffect(() => {
    if (count === 0) return;
    pageCount.set(count);
    ready.set(true);
  }, [count, pageCount, ready]);
  // The furthest page the reader's written and then left: it never writes itself again this visit.
  const [left, setLeft] = useState(-1);

  const reach = (page: number) => {
    setCurrent(page);
    if (page < furthest) setLeft(Math.max(left, furthest));
    if (page <= furthest) return;
    setFurthest(page);
    setHurry(false);
    setIsWriting(true);
    writing.set(true);
  };
  const written = () => {
    setIsWriting(false);
    writing.set(false);
  };

  useAnimatedReaction(
    () =>
      !ready.value || inside.value < ZOOM_SCROLL - ARRIVED
        ? -1
        : Math.min(pageCount.value - 1, Math.max(0, Math.round(blockAt(inside.value)))),
    (now, before) => {
      if (now >= 0 && now !== before) runOnJS(reach)(now);
    },
  );
  useAnimatedReaction(
    () => skips.value,
    (now, before) => {
      if (before !== null && now !== before) runOnJS(setHurry)(true);
    },
  );

  const words = useAnimatedStyle(() => ({
    opacity: zoomPageIn(zoomAt(inside.value)) * (1 - clearing.value),
  }));
  const paper = useAnimatedStyle(() => ({ opacity: zoomPageIn(zoomAt(inside.value)) }));

  const pageAt = (index: number, page: FacultyPage) =>
    index === furthest && left < furthest ? (
      <WritingPage page={page} hurry={hurry} onWritten={written} />
    ) : (
      <WrittenPage page={page} />
    );
  const onLast = pages !== null && current === last;

  return (
    <View testID={testID} style={StyleSheet.absoluteFill} pointerEvents="box-none">
      <Animated.View
        pointerEvents="none"
        style={[StyleSheet.absoluteFill, { backgroundColor: colors.background }, paper]}
      />
      <Animated.View
        pointerEvents="box-none"
        style={[styles.sheet, { paddingTop: topRoom, paddingBottom: foot }, words]}
      >
        <FacultyPager testID={`${testID}-back`} way="up" stops={current} showing={current > 0} />
        <View
          pointerEvents="none"
          style={styles.room}
          onLayout={(event) => setRoomHeight(event.nativeEvent.layout.height)}
        >
          {/* Pages not yet reached aren't drawn at all. */}
          {pages?.slice(0, furthest + 1).map((page, index) => (
            <PageInPlace key={page[0] ?? index} index={index} inside={inside}>
              {pageAt(index, page)}
            </PageInPlace>
          ))}
          <Measuring needed={needed} width={textWidth} onMeasured={onMeasured} />
        </View>
        {onLast ? (
          <View style={styles.doneRoom} pointerEvents="box-none">
            {!isWriting && (
              <Animated.View entering={FadeIn}>
                <Button testID={`${testID}-done`} label="Done" onPress={onDone} />
              </Animated.View>
            )}
          </View>
        ) : (
          <FacultyPager
            testID={`${testID}-on`}
            way="down"
            stops={Math.max(0, last - current)}
            showing={pages !== null && !isWriting}
          />
        )}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  sheet: { flex: 1 },
  room: { flex: 1, overflow: "hidden" },
  inPlace: { ...StyleSheet.absoluteFill, justifyContent: "center", paddingHorizontal: TEXT_INSET },
  measuring: { position: "absolute", top: 0, left: 0, height: 0, opacity: 0, overflow: "hidden" },
  doneRoom: { height: PAGER_HEIGHT, justifyContent: "flex-end", paddingHorizontal: PAGE_INSET },
});
