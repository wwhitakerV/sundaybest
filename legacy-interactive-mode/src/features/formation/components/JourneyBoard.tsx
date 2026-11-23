import { useEffect, useImperativeHandle, useMemo, useState, type Ref } from "react";
import { StyleSheet, View, useWindowDimensions } from "react-native";
import { Gesture, GestureDetector, GestureHandlerRootView } from "react-native-gesture-handler";
import Animated, {
  runOnJS,
  useAnimatedReaction,
  useAnimatedStyle,
  useDerivedValue,
  type SharedValue,
} from "react-native-reanimated";

import { tapFeedback } from "@/core/haptics/haptics";
import { space, useTheme } from "@/theme";
import { useFrameClearance } from "@/ui/organisms/ScrollFrame";
import { PAGE_INSET } from "@/ui/organisms/Screen";
import { useJourneyMotion } from "../hooks/use-journey-motion";
import type { BoardStation } from "../logic/board-stations";
import { journeyAt, journeyLayoutOf, type BandNow } from "../logic/day-band";
import { IDEAL_OBJECTS } from "../logic/formation-ideal";
import { placesAt } from "../logic/formation-track";
import { zoomAt, zoomOthersFade } from "../logic/journey-motion";
import { FacultyExperience } from "./FacultyExperience";
import { FormationTrackBoard } from "./FormationTrackBoard";
import { JourneyFooter } from "./JourneyFooter";
import { JourneyHero } from "./JourneyHero";
import type { PlanBoardHandle } from "./TrackBoard";
import { TrackTicker } from "./TrackTicker";
import { ZoomingWords } from "./ZoomingWords";

/** The room between the head and the board. */
const STAGE_GAP = space[8];
/** A step's travel, of the screen's width. */
const STEP_SHARE = 0.65;

export type JourneyBoardProps = {
  /** Every station of every day, top to bottom (`BoardStation`). */
  stations: readonly BoardStation[];
  /** Where it opens: the next thing to do. */
  start: number;
  /** Done pressed on the faculty at this station. */
  onFinish: (station: number) => void;
  /** Written with the band on the screen, for `DayBand` over the whole page. */
  band: SharedValue<BandNow | null>;
  /** A band is on the page, and whether it is: what's under it takes no touch. */
  covered: boolean;
  onCovered: (covered: boolean) => void;
  /** Whether it's been scrolled into a faculty: so Back comes out of it. */
  onInside: (inside: boolean) => void;
  ref?: Ref<PlanBoardHandle>;
  testID: string;
};

/**
 * A plan's interactive board as a journey (board v3): the track's sculptures
 * and drawing under a head that says what the focused step asks, a footer
 * with the way into it, and a day's band between each day and the next
 * (`day-band`) — one continuous scroll, every day always in it. A scroll on
 * from a faculty still to do zooms into its sculpture (`journey-motion`,
 * `FacultyExperience`), and Done brings it back out, the next one ready. A tap
 * on the focused sculpture does the same; on a neighbour, brings it into focus.
 */
export function JourneyBoard({
  stations,
  start,
  onFinish,
  band,
  covered,
  onCovered,
  onInside,
  ref,
  testID,
}: JourneyBoardProps) {
  const { width, height } = useWindowDimensions();
  const { colors } = useTheme();
  const clearance = useFrameClearance();
  const objects = useMemo(() => stations.map((station) => station.object), [stations]);
  const days = useMemo(() => stations.map((station) => station.dayNumber), [stations]);
  // Finished here, ahead of the plan's own word coming back.
  const [finishedHere, setFinishedHere] = useState<readonly number[]>([]);
  const layout = useMemo(
    () =>
      journeyLayoutOf(
        objects,
        height,
        width * STEP_SHARE,
        stations.map(
          (station, i) =>
            station.object >= 0 && !station.locked && !station.finished && !finishedHere.includes(i),
        ),
      ),
    [objects, height, width, stations, finishedHere],
  );
  // It opens on the day screen of whatever's next to do, at any point in the study.
  const landing = objects.slice(0, start + 1).lastIndexOf(-1);
  const [startAt] = useState(layout.positions[Math.max(0, landing)] ?? 0);
  // Taken apart first: a worklet reading `motion.position` would carry all of `motion` across.
  const motion = useJourneyMotion(width * STEP_SHARE, layout, startAt);
  const { position, inside, clearing, writing, skips, pageCount, drawIn, pan, goTo, open, close } =
    motion;
  const { near, isInside } = motion;
  useImperativeHandle(
    ref,
    () => ({ goTo: (station: number) => goTo(layout.positions[station] ?? 0), close: () => close() }),
    [close, goTo, layout],
  );

  const now = useDerivedValue(() => journeyAt(position.value, layout));
  const shown = useDerivedValue(() => now.value.shown);
  useAnimatedReaction(
    () => now.value.band,
    (value) => band.set(value),
  );
  // While a band's on the page, what's under it takes no touch: the finger moves the board.
  useAnimatedReaction(
    () => now.value.push !== 0,
    (value, before) => {
      if (value !== before) runOnJS(onCovered)(value);
    },
  );
  useEffect(() => onInside(isInside), [isInside, onInside]);
  const page = useAnimatedStyle(() => ({ transform: [{ translateY: now.value.push }] }));
  const zoom = useDerivedValue(() => zoomAt(inside.value));
  const others = useDerivedValue(() => zoomOthersFade(zoom.value));

  const [frame, setFrame] = useState({ height: 0, stageY: 0 });
  const heading = { top: -frame.stageY, bottom: -STAGE_GAP };
  const inHand = stations[Math.min(stations.length - 1, near)];
  // The faculty scrolled into, kept while the page behind it moves on.
  const [opened, setOpened] = useState<number | null>(null);
  if (isInside && opened === null) setOpened(near);
  if (!isInside && opened !== null) setOpened(null);

  const openFocused = () => {
    tapFeedback();
    open();
  };
  const done = () => {
    if (opened === null) return;
    onFinish(opened);
    setFinishedHere((current) => [...current, opened]);
    const next = opened + 1;
    // The next faculty ready; after a day's last, its own, the next day's band below it.
    close((objects[next] ?? -1) >= 0 ? layout.positions[next] : layout.positions[opened]);
  };

  // Which sculpture a tap found, of the day in hand: the focused one opens, a neighbour comes into focus.
  const tapAt = (x: number, y: number) => {
    if (covered || isInside) return;
    const places = placesAt(shown.get(), width, heading, objects);
    const hit = places.findIndex((place, i) => {
      const object = objects[i] ?? -1;
      if (object < 0 || days[i] !== inHand?.dayNumber) return false;
      return Math.hypot(place.x - x, place.y - y) < (IDEAL_OBJECTS[object]!.d * width) / 2;
    });
    if (hit < 0 || stations[hit]?.locked) return;
    if (hit === near) openFocused();
    else goTo(layout.positions[hit] ?? 0);
  };
  const { stageY } = frame;
  const tap = Gesture.Tap().onEnd((event) => {
    runOnJS(tapAt)(event.x + PAGE_INSET, event.y - stageY);
  });
  const openStation = opened === null ? undefined : stations[opened];

  return (
    <GestureHandlerRootView testID={testID} style={styles.fill}>
      <GestureDetector gesture={Gesture.Race(pan, tap)}>
        <View
          // Down to the screen's foot, so a finger on a bare band or a faculty's page moves it anywhere.
          style={[styles.fill, { marginBottom: -clearance.bottom }]}
          onLayout={(event) =>
            setFrame((current) => ({ ...current, height: event.nativeEvent.layout.height }))
          }
        >
          {/* The whole page, riding the band's edge between two days. */}
          <Animated.View style={[styles.fill, page]}>
            <View style={[styles.canvas, { top: -clearance.top, left: -PAGE_INSET }]}>
              <FormationTrackBoard
                testID={`${testID}-track`}
                width={width}
                height={clearance.top + frame.height}
                top={clearance.top + frame.stageY}
                heading={heading}
                stations={stations}
                shown={shown}
                near={near}
                drawIn={drawIn}
                accent={colors.accent}
                days={days}
                zoom={zoom}
              />
            </View>
            <ZoomingWords zoom={zoom} strength={others} stageY={frame.stageY}>
              <JourneyHero
                testID={`${testID}-hero`}
                stations={stations}
                shown={shown}
                near={near}
                width={width - PAGE_INSET * 2}
                screenWidth={width}
              />
              <View
                style={styles.stage}
                onLayout={(event) =>
                  setFrame((current) => ({ ...current, stageY: event.nativeEvent.layout.y }))
                }
              >
                <TrackTicker testID={`${testID}-ticker`} shown={shown} />
              </View>
            </ZoomingWords>
          </Animated.View>
        </View>
      </GestureDetector>
      <JourneyFooter
        testID={`${testID}-footer`}
        station={inHand}
        width={width}
        covered={covered || isInside}
        strength={others}
        onOpen={openFocused}
      />
      {openStation && (
        <View
          pointerEvents="box-none"
          style={[styles.over, { top: -clearance.top, left: -PAGE_INSET, width, height }]}
        >
          <FacultyExperience
            testID={`${testID}-faculty`}
            station={openStation}
            inside={inside}
            clearing={clearing}
            writing={writing}
            skips={skips}
            pageCount={pageCount}
            topRoom={clearance.top}
            onDone={done}
          />
        </View>
      )}
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  canvas: { position: "absolute" },
  over: { position: "absolute" },
  stage: { flex: 1, marginTop: STAGE_GAP, paddingTop: space[8] },
});
