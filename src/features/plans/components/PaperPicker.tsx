import { useEffect, useState } from "react";
import { Pressable, StyleSheet, View, type LayoutChangeEvent } from "react-native";
import Animated, {
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";

import type { ReadingPaper } from "@/types/domain";
import { READING_PAPERS, ThemeScope, motion, radius, space, useTheme } from "@/theme";
import { SerifTitle } from "@/ui/typography/SerifTitle";
import { SFProLabel } from "@/ui/typography/SFProLabel";

/** A swatch is a page in miniature: 3 wide to 4 tall, so four sit in a row without a tall sheet. */
const ASPECT = 3 / 4;
/** The white between a swatch and the border round the one picked. */
const RING_GAP = space[4];
const RING = 2;
/** Slides as the day picker's highlight does. */
const SPRING = { ...motion.slide, reduceMotion: ReduceMotion.System };
const GAP = space[12];
/** Room round the row for the border to sit in. */
const INSET = RING_GAP + RING;

export type PaperPickerProps = {
  selected: ReadingPaper;
  onSelect: (paper: ReadingPaper) => void;
  testID: string;
};

/**
 * The papers the study can be read on — Cloud, Cream, Strato, Night — each a
 * page in miniature showing "Aa" in its own ink, its name under it. One
 * border, set off by a little white, slides to the paper picked; the name
 * picked is in ink, the rest in grey.
 */
export function PaperPicker({ selected, onSelect, testID }: PaperPickerProps) {
  const [width, setWidth] = useState(0);
  const count = READING_PAPERS.length;
  const swatch = width > 0 ? (width - INSET * 2 - GAP * (count - 1)) / count : 0;
  const index = Math.max(
    0,
    READING_PAPERS.findIndex((paper) => paper.id === selected),
  );

  return (
    <View
      testID={testID}
      accessibilityRole="radiogroup"
      onLayout={(event: LayoutChangeEvent) => setWidth(event.nativeEvent.layout.width)}
      style={styles.row}
    >
      {/* Remade once the row is measured, so it starts on the paper picked. */}
      <PaperRing
        key={swatch > 0 ? "measured" : "unmeasured"}
        x={index * (swatch + GAP)}
        swatch={swatch}
        testID={`${testID}-indicator`}
      />
      {READING_PAPERS.map((paper) => (
        <PaperOption
          key={paper.id}
          paper={paper}
          picked={paper.id === selected}
          onPress={() => onSelect(paper.id)}
          testID={`${testID}-${paper.id}`}
        />
      ))}
    </View>
  );
}

/** One paper: its swatch, "Aa" in its own ink on it, and its name under it — all of it pressed. */
function PaperOption({
  paper,
  picked,
  onPress,
  testID,
}: {
  paper: (typeof READING_PAPERS)[number];
  picked: boolean;
  onPress: () => void;
  testID: string;
}) {
  const theme = useTheme();
  return (
    <Pressable
      testID={testID}
      accessibilityRole="radio"
      accessibilityLabel={paper.label}
      accessibilityState={{ selected: picked }}
      onPress={onPress}
      style={styles.option}
    >
      <View
        testID={`${testID}-swatch`}
        style={[
          styles.swatch,
          {
            backgroundColor: paper.theme.colors.background,
            borderColor: theme.colors.containerBorder,
          },
        ]}
      >
        {/* Read in the paper's own theme, so "Aa" is its ink. */}
        <ThemeScope theme={paper.theme}>
          <SerifTitle variant="feature" tone="text">
            Aa
          </SerifTitle>
        </ThemeScope>
      </View>
      <SFProLabel variant="tag" tone={picked ? "text" : "textSupporting"} numberOfLines={1}>
        {paper.label}
      </SFProLabel>
    </Pressable>
  );
}

/** The border round the paper picked: in place from the start, then sliding to the next. */
function PaperRing({ x, swatch, testID }: { x: number; swatch: number; testID: string }) {
  const theme = useTheme();
  const position = useSharedValue(x);
  useEffect(() => {
    position.set(withSpring(x, SPRING));
  }, [position, x]);
  const style = useAnimatedStyle(() => ({ transform: [{ translateX: position.get() }] }));

  return (
    <Animated.View
      testID={testID}
      pointerEvents="none"
      style={[
        styles.ring,
        {
          width: swatch + INSET * 2,
          height: swatch / ASPECT + INSET * 2,
          borderColor: theme.colors.text,
          opacity: swatch > 0 ? 1 : 0,
        },
        style,
      ]}
    />
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", gap: GAP, padding: INSET },
  // Its swatch, then its name: the name clear of the border round the swatch.
  option: { flex: 1, alignItems: "center", gap: space[12] },
  swatch: {
    alignSelf: "stretch",
    aspectRatio: ASPECT,
    borderWidth: 1,
    borderRadius: radius[10],
    alignItems: "center",
    justifyContent: "center",
  },
  ring: {
    position: "absolute",
    top: 0,
    left: 0,
    borderWidth: RING,
    // Concentric with the swatch: its corner and the inset around it.
    borderRadius: radius[16],
  },
});
