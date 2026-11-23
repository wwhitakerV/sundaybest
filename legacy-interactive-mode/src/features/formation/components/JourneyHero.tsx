import { StyleSheet, View } from "react-native";
import Animated, { useAnimatedStyle, type SharedValue } from "react-native-reanimated";

import { useTheme } from "@/theme";
import { DisplayTitle } from "@/ui/typography/DisplayTitle";
import { MonoLabel } from "@/ui/typography/MonoLabel";
import type { BoardStation } from "../logic/board-stations";
import { HeaderRing, IDEAL_TITLE_ROOM, TITLE_BOX, UnderTitle } from "./IdealHeader";

/** How far one step's words travel as the board moves a step (points), and how soon they fade. */
const ROLL = { travel: 56, fade: 1.6 };
/** How many stations either side of the one in hand keep their words drawn: past one, they've faded. */
const DRAWN = 2;
/** The label's row, as tall as the ring beside it. */
const ROW_HEIGHT = 22;

type StepWordsProps = {
  station: BoardStation;
  index: number;
  shown: SharedValue<number>;
  box: { width: number; height: number };
};

/** A step's day and faculty, and its question as large as the box allows: rolling with the board. */
function StepWords({ station, index, shown, box }: StepWordsProps) {
  const style = useAnimatedStyle(() => {
    const off = index - shown.value;
    return {
      opacity: Math.max(0, 1 - Math.abs(off) * ROLL.fade),
      transform: [{ translateY: off * ROLL.travel }],
    };
  });
  return (
    <Animated.View style={[styles.words, style]}>
      <View style={styles.row}>
        <MonoLabel variant="label" tone={station.locked ? "textMuted" : "accent"}>
          {station.heroLabel}
        </MonoLabel>
      </View>
      <DisplayTitle
        variant="fill"
        tone={station.locked ? "textMuted" : "text"}
        style={[styles.title, box]}
      >
        {station.title}
      </DisplayTitle>
    </Animated.View>
  );
}

export type JourneyHeroProps = {
  stations: readonly BoardStation[];
  shown: SharedValue<number>;
  /** The station in hand: only the words round it are drawn. */
  near: number;
  /** The page's width less its insets, and the screen's. */
  width: number;
  screenWidth: number;
  testID: string;
};

/**
 * The journey's head, in the box the plan's old title took: the words always
 * fill it (`DisplayTitle` `fill`), short or long, so it takes the same space
 * and the drawing under it stays where it was. The focused step's day and faculty and its question,
 * rolling with the board one to one with the finger.
 */
export function JourneyHero({ stations, shown, near, width, screenWidth, testID }: JourneyHeroProps) {
  const { colors } = useTheme();
  const box = { width, height: screenWidth * TITLE_BOX.height };
  const height = ROW_HEIGHT + IDEAL_TITLE_ROOM.marginTop + box.height;
  return (
    <View testID={testID}>
      <View style={[styles.clip, { height, marginBottom: IDEAL_TITLE_ROOM.marginBottom }]}>
        {stations.map((station, i) =>
          station.object < 0 || Math.abs(i - near) > DRAWN ? null : (
            <StepWords key={station.key} station={station} index={i} shown={shown} box={box} />
          ),
        )}
        <View style={styles.ring}>
          <HeaderRing colour={colors.accent} />
        </View>
      </View>
      <UnderTitle width={width} colour={colors.accent} />
    </View>
  );
}

const styles = StyleSheet.create({
  clip: { overflow: "hidden" },
  words: StyleSheet.absoluteFill,
  row: { height: ROW_HEIGHT, justifyContent: "center" },
  title: { marginTop: IDEAL_TITLE_ROOM.marginTop },
  ring: { position: "absolute", top: 0, right: 0 },
});
