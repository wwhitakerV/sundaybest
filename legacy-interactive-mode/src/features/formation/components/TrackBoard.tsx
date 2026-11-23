import { useImperativeHandle, useState, type Ref } from "react";
import { StyleSheet, View, useWindowDimensions } from "react-native";
import { GestureDetector, GestureHandlerRootView } from "react-native-gesture-handler";
import { Info, List } from "lucide-react-native";

import { space, useTheme } from "@/theme";
import { CompactButton } from "@/ui/atoms/CompactButton";
import { HeaderIconButton } from "@/ui/atoms/HeaderIconButton";
import { useFrameClearance } from "@/ui/organisms/ScrollFrame";
import { PAGE_INSET } from "@/ui/organisms/Screen";
import { useTrackMotion } from "../hooks/use-track-motion";
import type { BoardStation } from "../logic/board-stations";
import { IDEAL_OBJECTS } from "../logic/formation-ideal";
import { FormationTrackBoard } from "./FormationTrackBoard";
import { IdealHeader } from "./IdealHeader";
import { TrackText } from "./TrackText";
import { TrackTicker } from "./TrackTicker";

/** The room between the heading and the board. */
const STAGE_GAP = space[8];
/** The ticker's width: its marker's length. */
const TICKER_WIDTH = 16;

/** What the plan page can ask of its board: glide to a station (from the plan as text). */
export type PlanBoardHandle = {
  goTo: (station: number) => void;
  /** Out of a faculty it's been scrolled into, without finishing it: the journey only. */
  close?: () => void;
};

export type TrackBoardProps = {
  /** The plan's title: none until it's in, its box held open meanwhile. */
  title: string | null;
  /** Every station of every day, top to bottom (`BoardStation`). */
  stations: readonly BoardStation[];
  /** Where it opens: the next thing to do. */
  start: number;
  onAbout: () => void;
  /** Opens the whole plan as text. */
  onOpenText: () => void;
  ref?: Ref<PlanBoardHandle>;
  testID: string;
};

/**
 * A plan's interactive board as a track (board v1: vIdeal 2's track, every
 * day stacked down it — kept behind the development sheet beside the
 * stage, `StageBoard`):
 * the title, About this plan at its top right, then the track — moved by a
 * finger anywhere on the page, each station riding up into the eye's place,
 * its words and the day's ticker beside it — and, floating at its foot, the
 * plan as text. The page round it (its header) is the plan page's.
 */
export function TrackBoard({
  title,
  stations,
  start,
  onAbout,
  onOpenText,
  ref,
  testID,
}: TrackBoardProps) {
  const { colors } = useTheme();
  const { width } = useWindowDimensions();
  const clearance = useFrameClearance();
  const motion = useTrackMotion(width, Math.max(0, stations.length - 1), start);
  useImperativeHandle(ref, () => ({ goTo: motion.goTo }), [motion.goTo]);
  const [page, setPage] = useState({ height: 0, stageY: 0 });
  const first = IDEAL_OBJECTS[0]!;
  // The words run from the inset to just short of the object in hand.
  const wordsWidth =
    (first.x - first.d / 2) * width - PAGE_INSET - TICKER_WIDTH - space[12] - space[16];

  return (
    <GestureHandlerRootView testID={testID} style={styles.fill}>
      <GestureDetector gesture={motion.gesture}>
        <View
          style={styles.fill}
          onLayout={(event) =>
            setPage((current) => ({ ...current, height: event.nativeEvent.layout.height }))
          }
        >
          {/* Behind everything, up under the header and down to the screen's foot. */}
          <View style={[styles.canvas, { top: -clearance.top, left: -PAGE_INSET }]}>
            <FormationTrackBoard
              testID={`${testID}-track`}
              width={width}
              height={clearance.top + page.height + clearance.bottom}
              top={clearance.top + page.stageY}
              // The heading runs from the page's top to just above the board.
              heading={{ top: -page.stageY, bottom: -STAGE_GAP }}
              stations={stations}
              shown={motion.shown}
              near={motion.near}
              drawIn={motion.drawIn}
              accent={colors.accent}
            />
          </View>
          <IdealHeader
            testID={`${testID}-header`}
            width={width - PAGE_INSET * 2}
            screenWidth={width}
            title={title}
            accessory={
              <CompactButton
                testID={`${testID}-about`}
                label="About this plan"
                icon={Info}
                tone="muted"
                onPress={onAbout}
              />
            }
          />
          <View
            style={styles.stage}
            onLayout={(event) =>
              setPage((current) => ({ ...current, stageY: event.nativeEvent.layout.y }))
            }
          >
            <View style={styles.beside}>
              <TrackTicker testID={`${testID}-ticker`} shown={motion.shown} />
              <TrackText
                testID={`${testID}-words`}
                stations={stations}
                shown={motion.shown}
                near={motion.near}
                width={wordsWidth}
              />
            </View>
          </View>
          <View style={[styles.text, { bottom: clearance.bottom + space[16] }]}>
            <HeaderIconButton
              testID={`${testID}-text`}
              icon={List}
              accessibilityLabel="The plan as text"
              onPress={onOpenText}
            />
          </View>
        </View>
      </GestureDetector>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  canvas: { position: "absolute" },
  stage: { flex: 1, marginTop: STAGE_GAP },
  beside: { flexDirection: "row", gap: space[12], paddingTop: space[8] },
  text: { position: "absolute", right: 0 },
});
