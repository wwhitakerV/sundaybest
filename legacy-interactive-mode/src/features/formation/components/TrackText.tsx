import { StyleSheet, View } from "react-native";
import Animated, { useAnimatedStyle, type SharedValue } from "react-native-reanimated";
import { Lock } from "lucide-react-native";

import { iconSize, space, useTheme } from "@/theme";
import { MonoLabel } from "@/ui/typography/MonoLabel";
import { SerifTitle } from "@/ui/typography/SerifTitle";
import { SFProBody } from "@/ui/typography/SFProBody";
import type { BoardStation } from "../logic/board-stations";

/** How far one station's words travel as the track moves a station (points), and how soon they fade. */
const TEXT = { travel: 56, fade: 1.6 };
/** The words' box: tall enough for a label, a three-line title and a line. */
const TEXT_HEIGHT = 168;
/** The short red rule over each station's words. */
const RULE = { width: 24, height: 2 };
/** How many stations either side of the one in hand keep their words drawn: past one, they've faded. */
const DRAWN = 2;

/** One station's words, rolling up with the track: in place at its own station, gone a station either side. */
function StationWords({
  station,
  index,
  shown,
}: {
  station: BoardStation;
  index: number;
  shown: SharedValue<number>;
}) {
  const { colors } = useTheme();
  const style = useAnimatedStyle(() => {
    const off = index - shown.value;
    return {
      opacity: Math.max(0, 1 - Math.abs(off) * TEXT.fade),
      transform: [{ translateY: off * TEXT.travel }],
    };
  });
  return (
    <Animated.View style={[styles.words, style]}>
      <View style={[styles.rule, { backgroundColor: colors.accent }]} />
      <View style={styles.label}>
        {station.locked && <Lock size={iconSize.pillChevron} color={colors.textMuted} />}
        <MonoLabel variant="label" tone={station.locked ? "textMuted" : "accent"}>
          {station.label}
        </MonoLabel>
      </View>
      <SerifTitle
        variant="heading"
        tone={station.locked ? "textMuted" : "text"}
        style={styles.title}
        numberOfLines={3}
      >
        {station.title}
      </SerifTitle>
      {station.body && (
        <SFProBody variant="note" tone="textSupporting" numberOfLines={1}>
          {station.body}
        </SFProBody>
      )}
    </Animated.View>
  );
}

export type TrackTextProps = {
  stations: readonly BoardStation[];
  shown: SharedValue<number>;
  /** The station in hand: only the words round it are drawn. */
  near: number;
  width: number;
  testID?: string;
};

/**
 * The words of the station in hand, beside it: each station's words roll
 * up with the track, one to one with the finger — half way between two, both
 * show half way — never cross-fading on their own.
 */
export function TrackText({ stations, shown, near, width, testID }: TrackTextProps) {
  return (
    <View testID={testID} pointerEvents="none" style={[styles.box, { width }]}>
      {stations.map((station, i) =>
        Math.abs(i - near) > DRAWN ? null : (
          <StationWords key={station.key} station={station} index={i} shown={shown} />
        ),
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { height: TEXT_HEIGHT, overflow: "hidden" },
  words: { ...StyleSheet.absoluteFill, gap: space[8] },
  rule: { width: RULE.width, height: RULE.height, marginBottom: space[4] },
  label: { flexDirection: "row", alignItems: "center", gap: space[4] },
  title: { marginTop: space[2] },
});
