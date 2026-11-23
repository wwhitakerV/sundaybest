import { useEffect, useMemo } from "react";
import { StyleSheet, View, useWindowDimensions } from "react-native";
import { Canvas, Circle, Path, Skia } from "@shopify/react-native-skia";
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { ArrowDown, ArrowUp } from "lucide-react-native";

import { FORMATION_PAPER, iconSize, motion, space, useTheme } from "@/theme";
import { PAGE_INSET } from "@/ui/organisms/Screen";
import { pencilStrokesOf } from "../logic/formation-pencil";
import { withAlpha } from "./ideal-paint";
import { addSmooth } from "./track-path";
import { TrackAccents } from "./TrackAccents";

/** The words' margin from the screen's sides, generous as a printed page's: the pager runs down it, as a margin line. */
export const TEXT_INSET = PAGE_INSET + space[12];
/** The space each pager keeps, whether it's showing or not, so the words never shift (points). */
export const PAGER_HEIGHT = 112;
/** The arrow's weight: fine, as the drawing's lines are. */
const ARROW_WEIGHT = 1.25;
/** The stops down the line: their radius, and how far apart (points). */
const STOP = { r: 2.6, every: 13, first: 8 };
/** How strong the way on's line and stops are: darker than the way back's. */
const STRENGTH_ON = { line: 0.8, stops: 0.9 };
/** How far the way on drifts down as it fades in, once, so it's noticed (points). */
const ARRIVE_DRIFT = 4;
/** Where the accents gather across the screen, in the open space beside the words' edge. The lower set is turned round, so it's given the other side. */
const ACCENTS_ACROSS = { up: 0.62, down: 0.38 };
/** How strong the way back's line and stops are, and the accents. */
const STRENGTH = { line: 0.42, stops: 0.62, accents: 0.42 };
/** How the line wanders off straight, as a hand's does (points). */
const WANDER = [0, 1.4, -1, 0.8, 0];
/** How long it fades in or out (ms). */
const FADE_MS = motion.reveal.durationMs;

export type FacultyPagerProps = {
  /** Which way it points: back up to the pages read, or on down to those to come. */
  way: "up" | "down";
  /** How many pages lie that way. */
  stops: number;
  /** Whether the pager's showing: its accents stay either way, framing the page. */
  showing: boolean;
  testID: string;
};

/**
 * A page's pager, down the words' left edge as a margin line: an arrow with a
 * tail, a stop to each page that way on a fine hand-drawn line running towards
 * the words, in the track's own pencil, with a few of its marks gathered in the
 * open space beside it. The way back is muted, its stops solid. The way on is
 * the one touch of colour on the page, darker, its stops hollow, and drifts
 * into place as it fades in.
 */
export function FacultyPager({ way, stops, showing, testID }: FacultyPagerProps) {
  const { colors } = useTheme();
  const { width } = useWindowDimensions();
  const Arrow = way === "up" ? ArrowUp : ArrowDown;
  const lineX = TEXT_INSET + iconSize.pillChevron / 2;
  const strength = way === "up" ? STRENGTH : STRENGTH_ON;
  const lineHeight = PAGER_HEIGHT - iconSize.pillChevron - space[8];

  const drawing = useMemo(() => {
    const points = WANDER.map((wander, i) => ({
      x: lineX + wander,
      y: (lineHeight * i) / (WANDER.length - 1),
    }));
    return {
      lines: pencilStrokesOf(points, way === "up" ? 3 : 5).map((stroke) => {
        const builder = Skia.PathBuilder.Make();
        addSmooth(builder, stroke.points);
        return {
          path: builder.build(),
          width: stroke.width,
          colour: withAlpha(FORMATION_PAPER.graphite, strength.line),
        };
      }),
      stop: withAlpha(FORMATION_PAPER.graphite, strength.stops),
    };
  }, [lineHeight, lineX, strength, way]);
  const accentsAt = useMemo(
    () => ({ x: width * ACCENTS_ACROSS[way], y: lineHeight / 2 }),
    [lineHeight, way, width],
  );

  const shown = useSharedValue(showing ? 1 : 0);
  useEffect(() => {
    shown.set(withTiming(showing ? 1 : 0, { duration: FADE_MS }));
  }, [showing, shown]);
  const fade = useAnimatedStyle(() => ({
    opacity: shown.value,
    transform: [{ translateY: way === "down" ? (shown.value - 1) * ARRIVE_DRIFT : 0 }],
  }));

  // Drawn from the arrow's end: the lower one is the upper turned over, stops still nearest its arrow.
  const turned = way === "down" && styles.turned;
  const flippedAccents = way === "down" && styles.rotated;
  return (
    <View testID={testID} style={[styles.pager, way === "down" && styles.downward]} pointerEvents="none">
      <View style={[styles.layer, { height: lineHeight }, way === "down" ? styles.atTop : styles.atBottom]}>
        <Canvas style={[{ width, height: lineHeight }, flippedAccents]}>
          <TrackAccents at={accentsAt} strength={STRENGTH.accents} />
        </Canvas>
      </View>
      <Animated.View style={[styles.mark, way === "down" && styles.markDown, fade]}>
        <View style={styles.arrow}>
          <Arrow
            size={iconSize.pillChevron}
            color={way === "up" ? colors.textMuted : colors.accent}
            strokeWidth={ARROW_WEIGHT}
          />
        </View>
        <Canvas style={[{ width, height: lineHeight }, turned]}>
          {drawing.lines.map((line, i) => (
            <Path
              key={`line-${i}`}
              path={line.path}
              style="stroke"
              strokeWidth={line.width}
              strokeCap="round"
              color={line.colour}
            />
          ))}
          {Array.from({ length: stops }, (_, i) => (
            <Circle
              key={`stop-${i}`}
              cx={lineX}
              cy={STOP.first + i * STOP.every}
              r={STOP.r}
              color={way === "up" ? drawing.stop : colors.background}
            />
          ))}
          {way === "down" &&
            Array.from({ length: stops }, (_, i) => (
              <Circle
                key={`ring-${i}`}
                cx={lineX}
                cy={STOP.first + i * STOP.every}
                r={STOP.r}
                style="stroke"
                strokeWidth={1}
                color={drawing.stop}
              />
            ))}
        </Canvas>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  pager: { height: PAGER_HEIGHT },
  downward: { justifyContent: "flex-end" },
  layer: { position: "absolute", left: 0, right: 0 },
  atTop: { top: 0 },
  atBottom: { bottom: 0 },
  mark: { gap: space[8] },
  arrow: { marginLeft: TEXT_INSET },
  markDown: { flexDirection: "column-reverse" },
  turned: { transform: [{ scaleY: -1 }] },
  rotated: { transform: [{ rotate: "180deg" }] },
});
