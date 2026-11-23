import { useImperativeHandle, useMemo, useState, type Ref } from "react";
import { StyleSheet, View, useWindowDimensions } from "react-native";
import { Gesture, GestureDetector, GestureHandlerRootView } from "react-native-gesture-handler";
import { runOnJS } from "react-native-reanimated";
import { ArrowDown } from "lucide-react-native";

import { iconSize, space, useTheme } from "@/theme";
import { useFrameClearance } from "@/ui/organisms/ScrollFrame";
import { PAGE_INSET } from "@/ui/organisms/Screen";
import { MonoLabel } from "@/ui/typography/MonoLabel";
import { useTrackMotion, type TrackFeel } from "../hooks/use-track-motion";
import type { BoardStation } from "../logic/board-stations";
import { STAGE_HERO, stagePlacesAt } from "../logic/stage-track";
import type { PlanBoardHandle } from "./TrackBoard";
import { StageCanvas } from "./StageCanvas";
import { StageMasthead } from "./StageMasthead";
import { StageWords } from "./StageWords";

/** The room between the masthead and the stage. */
const STAGE_GAP = space[24];
/** The room the next cue takes at the stage's foot. */
const CUE_ROOM = 44;
/**
 * The stage's feel: the finger and the sculptures move one to one (a
 * station to every 0.6 of the width, as far as they sit apart), and it
 * settles gently as it slows — never snapping mid-glide.
 */
const STAGE_FEEL: TrackFeel = { stepShare: 0.6, stiffness: 60 };

export type StageBoardProps = {
  /** The plan's title. */
  title: string | null;
  /** The plan's first visit on this phone: it opens on its title, large. */
  opening: boolean;
  /** Every station of every day, top to bottom (`BoardStation`). */
  stations: readonly BoardStation[];
  /** Where it opens: the next thing to do. */
  start: number;
  /** The sculpture in hand tapped, or Begin: its faculty opens. */
  onOpen: (station: number) => void;
  ref?: Ref<PlanBoardHandle>;
  testID: string;
};

/**
 * A plan's interactive board as a stage (board v2): its head (the plan's
 * opening, then the day in hand), and one sculpture the centrepiece, off
 * the page's middle, its words on the other side and Begin under them —
 * the passed one rising away, the next below and partly in view, the
 * pencil line between — and the way on at its foot. A finger moves it; it
 * settles gently. A tap on the centrepiece opens it; on a neighbour, brings
 * it into the hand. Nothing opens by itself.
 */
export function StageBoard({ title, opening, stations, start, onOpen, ref, testID }: StageBoardProps) {
  const { colors } = useTheme();
  const { width } = useWindowDimensions();
  const clearance = useFrameClearance();
  const last = Math.max(0, stations.length - 1);
  const motion = useTrackMotion(width, last, start, STAGE_FEEL);
  useImperativeHandle(ref, () => ({ goTo: motion.goTo }), [motion.goTo]);

  // The opening gives way for good once the board moves off where it opened.
  const [moved, setMoved] = useState(false);
  if (!moved && motion.near !== start) setMoved(true);
  const [page, setPage] = useState({ height: 0, headFoot: 0 });
  const top = page.headFoot + STAGE_GAP;
  const area = { top, height: Math.max(0, page.height - top - CUE_ROOM) };
  const objects = useMemo(() => stations.map((station) => station.object), [stations]);
  const inHand = stations[motion.near];

  // Which sculpture a tap found: the centrepiece opens, a neighbour comes into the hand.
  const tapAt = (x: number, y: number) => {
    const places = stagePlacesAt(motion.shown.get(), width, area, objects);
    const hit = places.findIndex((place, i) => {
      const r = (STAGE_HERO * width * place.scale) / 2;
      return objects[i]! >= 0 && Math.hypot(place.x - x, place.y - y) < r;
    });
    if (hit < 0 || stations[hit]?.locked) return;
    if (hit === motion.near) onOpen(hit);
    else motion.goTo(hit);
  };
  // The tap lands on the inset page; the stage is laid out in the screen's own width.
  const tap = Gesture.Tap().onEnd((event) => {
    runOnJS(tapAt)(event.x + PAGE_INSET, event.y);
  });

  return (
    <GestureHandlerRootView testID={testID} style={styles.fill}>
      <GestureDetector gesture={Gesture.Race(motion.gesture, tap)}>
        <View style={styles.fill} onLayout={(event) => setPage((now) => ({ ...now, height: event.nativeEvent.layout.height }))}>
          {/* The stage, in the screen's own width: the canvas, then each station's words. */}
          <View style={[styles.layer, { left: -PAGE_INSET, width, bottom: -clearance.bottom }]} pointerEvents="box-none">
            <StageCanvas
              testID={`${testID}-canvas`}
              width={width}
              height={page.height + clearance.bottom}
              area={area}
              stations={stations}
              shown={motion.shown}
              near={motion.near}
            />
            <StageWords
              stations={stations}
              shown={motion.shown}
              near={motion.near}
              width={width}
              area={area}
              onBegin={onOpen}
            />
          </View>
          <View onLayout={(event) => setPage((now) => ({ ...now, headFoot: event.nativeEvent.layout.height }))}>
            <StageMasthead
              testID={`${testID}-masthead`}
              title={title}
              station={inHand}
              opening={opening && !moved}
              width={width - PAGE_INSET * 2}
              screenWidth={width}
            />
          </View>
          {inHand?.next && (
            <View testID={`${testID}-next`} style={styles.cue} pointerEvents="none">
              <MonoLabel variant="label" tone="textMuted">
                {inHand.next}
              </MonoLabel>
              <ArrowDown size={iconSize.pillChevron} color={colors.textMuted} />
            </View>
          )}
        </View>
      </GestureDetector>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  layer: { position: "absolute", top: 0 },
  cue: {
    position: "absolute",
    bottom: space[8],
    left: 0,
    right: 0,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: space[6],
  },
});
