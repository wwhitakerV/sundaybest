import { Pressable, StyleSheet, View } from "react-native";
import Animated, { useAnimatedStyle, type SharedValue } from "react-native-reanimated";
import { Check, Lock, MoveRight } from "lucide-react-native";

import { iconSize, space, useTheme } from "@/theme";
import { PAGE_INSET } from "@/ui/organisms/Screen";
import { MonoLabel } from "@/ui/typography/MonoLabel";
import { SerifTitle } from "@/ui/typography/SerifTitle";
import { SFProBody } from "@/ui/typography/SFProBody";
import type { BoardStation } from "../logic/board-stations";
import { STAGE_HERO, stageAcross, stageYAt, wordsSideOf, type StageArea } from "../logic/stage-track";

/** How far above its object's centre a station's words begin (points): set beside it, a little high. */
const WORDS_LIFT = 72;
/** How quickly a station's words fade as it leaves the hand. */
const FADE = 1.4;
/** The room between the words and the sculpture. */
const BESIDE = space[16];

/** A faculty's words: its stage line, its question and its way in. */
function FacultyWords({ station, onBegin }: { station: BoardStation; onBegin: () => void }) {
  const { colors } = useTheme();
  const name = station.label;
  return (
    <>
      <View style={styles.line}>
        <MonoLabel variant="label" tone={station.locked ? "textMuted" : "accent"}>
          {station.stage}
        </MonoLabel>
        {station.finished && <Check size={iconSize.pillChevron} color={colors.accent} />}
        <MonoLabel variant="label" tone="textMuted">
          {station.count}
        </MonoLabel>
      </View>
      <SerifTitle variant="question" tone={station.locked ? "textMuted" : "text"} numberOfLines={5}>
        {station.title}
      </SerifTitle>
      {!station.locked && (
        <Pressable
          testID={`stage-begin-${station.key}`}
          accessibilityRole="button"
          onPress={onBegin}
          hitSlop={space[12]}
          style={styles.begin}
        >
          <SFProBody variant="label" tone="accent">
            {station.finished ? `Open ${name} again` : `Begin ${name}`}
          </SFProBody>
          <MoveRight size={iconSize.pillChevron} color={colors.accent} />
        </Pressable>
      )}
    </>
  );
}

/** A day's own station: its editorial moment — its number of the plan's, its title, what it sets out to do. */
function DayWords({ station }: { station: BoardStation }) {
  const { colors } = useTheme();
  return (
    <>
      <MonoLabel variant="label" tone={station.locked ? "textMuted" : "accent"}>
        {station.dayLabel}
      </MonoLabel>
      <SerifTitle variant="feature" tone={station.locked ? "textMuted" : "text"} numberOfLines={3}>
        {station.dayTitle}
      </SerifTitle>
      {station.focus && (
        <SFProBody variant="bodyLoose" tone="textSupporting">
          {station.focus}
        </SFProBody>
      )}
      {station.body && (
        <View style={styles.line}>
          <Lock size={iconSize.pillChevron} color={colors.textMuted} />
          <SFProBody variant="rowDetail" tone="textMuted">
            {station.body}
          </SFProBody>
        </View>
      )}
    </>
  );
}

/** Where a station's words sit: beside its sculpture on the other side, or across the page for a day's own. */
function frameOf(station: BoardStation, width: number) {
  if (station.object < 0) return { left: PAGE_INSET, width: width - PAGE_INSET * 2 };
  const x = stageAcross(station.object, width);
  const half = (STAGE_HERO * width) / 2;
  return wordsSideOf(x, width) === "left"
    ? { left: PAGE_INSET, width: x - half - BESIDE - PAGE_INSET }
    : { left: x + half + BESIDE, width: width - x - half - BESIDE - PAGE_INSET };
}

function StationWords({
  station,
  index,
  shown,
  width,
  area,
  inHand,
  onBegin,
}: {
  station: BoardStation;
  index: number;
  shown: SharedValue<number>;
  width: number;
  area: StageArea;
  inHand: boolean;
  onBegin: (station: number) => void;
}) {
  const style = useAnimatedStyle(() => {
    const off = index - shown.value;
    return {
      opacity: Math.max(0, 1 - Math.abs(off) * FADE),
      transform: [{ translateY: stageYAt(off, width, area) - WORDS_LIFT }],
    };
  });
  return (
    <Animated.View
      pointerEvents={inHand ? "box-none" : "none"}
      style={[styles.words, frameOf(station, width), style]}
    >
      {station.object < 0 ? (
        <DayWords station={station} />
      ) : (
        <FacultyWords station={station} onBegin={() => onBegin(index)} />
      )}
    </Animated.View>
  );
}

export type StageWordsProps = {
  stations: readonly BoardStation[];
  shown: SharedValue<number>;
  near: number;
  width: number;
  area: StageArea;
  /** Begin pressed on the station in hand. */
  onBegin: (station: number) => void;
};

/**
 * Each station's words, riding with their sculpture and set on its other
 * side, ragged as an editorial column — only the one in hand whole, the
 * others fading as they go.
 */
export function StageWords({ stations, near, ...props }: StageWordsProps) {
  return (
    <>
      {stations.map((station, i) =>
        Math.abs(i - near) > 1 ? null : (
          <StationWords key={station.key} station={station} index={i} inHand={i === near} {...props} />
        ),
      )}
    </>
  );
}

const styles = StyleSheet.create({
  words: { position: "absolute", top: 0, gap: space[12] },
  line: { flexDirection: "row", alignItems: "center", gap: space[8] },
  begin: { flexDirection: "row", alignItems: "center", gap: space[6], alignSelf: "flex-start" },
});
