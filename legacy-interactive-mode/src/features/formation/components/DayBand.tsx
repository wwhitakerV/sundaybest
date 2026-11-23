import { StyleSheet, View, useWindowDimensions, type LayoutChangeEvent } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  type SharedValue,
} from "react-native-reanimated";
import { Check, Lock } from "lucide-react-native";

import { iconSize, space, useTheme } from "@/theme";
import { PAGE_INSET } from "@/ui/organisms/Screen";
import { MonoLabel } from "@/ui/typography/MonoLabel";
import { SFProBody } from "@/ui/typography/SFProBody";
import type { BoardStation } from "../logic/board-stations";
import { bandFill, bandMiddle, type BandNow } from "../logic/day-band";
import { smooth } from "../logic/formation-track";
import { BalancedTitle } from "./BalancedTitle";
import { DayBandCue } from "./DayBandCue";
import { DayFacultyTrack } from "./DayFacultyTrack";
import { HeaderRing, UnderTitle } from "./IdealHeader";

/** The tallest the title gets in the compact band, and the most it's scaled there (of its full size). */
const COMPACT_TITLE = { height: 66, scale: 0.5 };
/** The room the label and the gap under it take in the compact band (points). */
const COMPACT_LABEL = { height: 24, gap: space[6] };
/** The line art under the words, of the page's width. */
const UNDER_SHARE = 0.5;
const lerp = (a: number, b: number, t: number) => {
  "worklet";
  return a + (b - a) * t;
};

type Part = { y: number; height: number };

function partOf(event: LayoutChangeEvent): Part {
  const { y, height } = event.nativeEvent.layout;
  return { y, height };
}

type DayWordsProps = { station: BoardStation; index: number; band: SharedValue<BandNow | null> };

/**
 * One day's words: compact in the band as it comes in — its number and its
 * title, small, in the middle of what's showing — then growing into the
 * screen's middle, what it sets out to do arriving with them, as it fills.
 */
function DayWords({ station, index, band }: DayWordsProps) {
  const { colors } = useTheme();
  const { width, height } = useWindowDimensions();
  const labelPart = useSharedValue<Part>({ y: height / 2, height: COMPACT_LABEL.height });
  const titlePart = useSharedValue<Part>({ y: height / 2, height: COMPACT_TITLE.height });
  const pageWidth = width - PAGE_INSET * 2;

  const column = useAnimatedStyle(() => ({ opacity: band.value?.station === index ? 1 : 0 }));
  const label = useAnimatedStyle(() => {
    const now = band.value;
    if (!now) return { transform: [{ translateY: 0 }] };
    const fill = bandFill(now, height);
    const part = labelPart.value;
    const scale = Math.min(COMPACT_TITLE.scale, COMPACT_TITLE.height / titlePart.value.height);
    const compact = -(COMPACT_LABEL.gap + scale * titlePart.value.height) / 2;
    const natural = part.y + part.height / 2;
    const y = bandMiddle(now, height) + lerp(compact, natural - height / 2, fill);
    return { transform: [{ translateY: y - natural }] };
  });
  const title = useAnimatedStyle(() => {
    const now = band.value;
    if (!now) return { transform: [{ translateY: 0 }, { scale: 1 }] };
    const fill = bandFill(now, height);
    const part = titlePart.value;
    const least = Math.min(COMPACT_TITLE.scale, COMPACT_TITLE.height / part.height);
    const natural = part.y + part.height / 2;
    const compact = (COMPACT_LABEL.height + COMPACT_LABEL.gap) / 2;
    const y = bandMiddle(now, height) + lerp(compact, natural - height / 2, fill);
    return {
      transform: [
        { translateY: y - natural },
        { scale: lerp(least, 1, fill) },
      ],
    };
  });
  const rest = useAnimatedStyle(() => {
    const now = band.value;
    if (!now) return { opacity: 0, transform: [{ translateY: 0 }] };
    return {
      opacity: smooth(bandFill(now, height) * 2 - 1),
      transform: [{ translateY: bandMiddle(now, height) - height / 2 }],
    };
  });

  return (
    <Animated.View testID={`day-band-${station.key}`} style={[styles.column, column]}>
      <Animated.View style={rest}>
        <HeaderRing colour={colors.accent} />
      </Animated.View>
      <Animated.View style={label} onLayout={(event) => labelPart.set(partOf(event))}>
        <MonoLabel variant="dayBand" tone="accent">
          {station.dayLabel}
        </MonoLabel>
      </Animated.View>
      <Animated.View style={title} onLayout={(event) => titlePart.set(partOf(event))}>
        <BalancedTitle width={pageWidth}>{station.dayTitle}</BalancedTitle>
      </Animated.View>
      <Animated.View style={[styles.rest, rest]}>
        {station.dayDone && (
          <View style={styles.status}>
            <Check size={iconSize.pillChevron} color={colors.textSupporting} />
            <SFProBody variant="rowDetail" tone="textSupporting">
              Completed
            </SFProBody>
          </View>
        )}
        {station.opens && (
          <View style={styles.status}>
            <Lock size={iconSize.pillChevron} color={colors.textMuted} />
            <SFProBody variant="rowDetail" tone="textMuted">
              {station.opens}
            </SFProBody>
          </View>
        )}
        {station.facultyNow ? (
          <DayFacultyTrack faculty={station.facultyNow} />
        ) : (
          station.focus && (
            <SFProBody variant="reading" tone="textSupporting" style={styles.focus}>
              {station.focus}
            </SFProBody>
          )
        )}
        {!station.facultyNow && <UnderTitle width={pageWidth * UNDER_SHARE} colour={colors.accent} />}
      </Animated.View>
    </Animated.View>
  );
}

export type DayBandProps = {
  /** Every station of the board: each day's own has its words here. */
  stations: readonly BoardStation[];
  /** The band on the screen. */
  band: SharedValue<BandNow | null>;
  testID: string;
};

/**
 * The white band between two days (`day-band`), over the whole page, its
 * header and footer too — so resting on it is a bare white screen with the
 * day's words in the middle and, once it has filled, black sections at its
 * foot and head saying which way it goes from here. It never takes a touch: the finger on it still moves the board.
 */
export function DayBand({ stations, band, testID }: DayBandProps) {
  const { colors } = useTheme();
  const { height } = useWindowDimensions();
  const days = stations.flatMap((station, index) =>
    station.object < 0 ? [{ station, index }] : [],
  );
  const paper = useAnimatedStyle(() => {
    const now = band.value;
    if (!now) return { opacity: 0, transform: [{ translateY: 0 }, { scaleY: 1 }] };
    return {
      opacity: 1,
      transform: [
        { translateY: (now.top + now.bottom) / 2 - height / 2 },
        { scaleY: (now.bottom - now.top) / height },
      ],
    };
  });
  const topEdge = useAnimatedStyle(() => {
    const now = band.value;
    return {
      opacity: now ? 1 - bandFill(now, height) : 0,
      transform: [{ translateY: now?.top ?? 0 }],
    };
  });
  const bottomEdge = useAnimatedStyle(() => {
    const now = band.value;
    return {
      opacity: now ? 1 - bandFill(now, height) : 0,
      transform: [{ translateY: now?.bottom ?? 0 }],
    };
  });
  const rule = { backgroundColor: colors.divider };
  return (
    <View testID={testID} style={StyleSheet.absoluteFill} pointerEvents="none">
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: colors.background }, paper]} />
      <Animated.View style={[styles.rule, rule, topEdge]} />
      <Animated.View style={[styles.rule, rule, bottomEdge]} />
      {days.map(({ station, index }) => (
        <DayWords key={station.key} station={station} index={index} band={band} />
      ))}
      <DayBandCue testID={`${testID}-back`} edge="top" band={band} />
      <DayBandCue testID={`${testID}-cue`} edge="bottom" band={band} />
    </View>
  );
}

const styles = StyleSheet.create({
  column: {
    ...StyleSheet.absoluteFill,
    alignItems: "center",
    justifyContent: "center",
    gap: space[16],
    paddingHorizontal: PAGE_INSET,
  },
  rest: { alignItems: "center", gap: space[12] },
  status: { flexDirection: "row", alignItems: "center", gap: space[6] },
  focus: { textAlign: "center", paddingHorizontal: space[16] },
  rule: { position: "absolute", top: 0, left: 0, right: 0, height: StyleSheet.hairlineWidth },
});
