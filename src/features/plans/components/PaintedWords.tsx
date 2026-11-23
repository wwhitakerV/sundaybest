import { useState } from "react";
import { StyleSheet, View, type LayoutChangeEvent } from "react-native";

import { space, useTheme } from "@/theme";
import { PaintStroke } from "@/ui/atoms/PaintStroke";
import { PAGE_INSET } from "@/ui/organisms/Screen";
import { MonoLabel } from "@/ui/typography/MonoLabel";

/** The paint's full height, before its foot is cropped: thick enough to carry the words. */
const PAINT_BAND = 31;
/** How much of the band's foot is cropped away: its ragged bottom edge, so it sits as a strip. */
const PAINT_CROP = 5;
/**
 * The height every stage's label row keeps, painted or not — the strip as it
 * shows — so Plan Detail's order never shifts when the stage you're on moves.
 */
export const STAGE_LABEL_ROW = PAINT_BAND - PAINT_CROP;
/** The words' row's top padding: the words a point below its middle, on the paint's body. */
export const STAGE_LABEL_LIFT = space[2];
/** Its width at the default text size, until it's measured — the first frame is under the fade-in. */
const WORDS_GUESS = 90;
/**
 * Past the words, so their nearer letter sits on solid paint, clear of the
 * brush's tail: as tuned on Plan Detail's left-hand label (41) and its
 * right-hand Continue (36).
 */
const TAIL_ROOM_LEFT = 41;
const TAIL_ROOM_RIGHT = 36;
/**
 * How far the paint runs off the screen's edge: enough to cut its very
 * start, while its dry, broken edge still shows coming in, as on Home's
 * wordmark.
 */
const PAINT_BLEED = 17;

export type PaintedWordsProps = {
  /** What it says, in tracked capitals. */
  words: string;
  /** The longest words this place shows (its width is sized to them, so it never moves); `words` if left out. */
  sizedTo?: string;
  /** The edge it bleeds in from: the left as Home's wordmark does, or the right, the stroke mirrored. */
  side: "left" | "right";
  /** The words in the semibold cut: a call to act, read at a glance on the brush. */
  strong?: boolean;
};

/**
 * Words in white tracked capitals on the wordmark's own paint in SundayBest
 * red, bleeding in from the screen's edge — its dry start off the edge, its
 * tail past the words. One width for every set of words it shows
 * (`sizedTo`), so it never moves. From the right, the stroke is mirrored.
 */
export function PaintedWords({ words, sizedTo = words, side, strong = false }: PaintedWordsProps) {
  const variant = strong ? "labelTrackedStrong" : "labelTracked";
  const theme = useTheme();
  const [longest, setLongest] = useState(WORDS_GUESS);
  const right = side === "right";
  const shown = longest + (right ? TAIL_ROOM_RIGHT : TAIL_ROOM_LEFT);
  const width = shown + PAGE_INSET + PAINT_BLEED;

  return (
    <View style={[styles.shown, right && styles.toRight, { width: shown }]}>
      <View style={[styles.crop, { left: right ? 0 : shown - width, width }]}>
        <PaintStroke
          color={theme.colors.accent}
          style={[right && styles.mirrored, { width, height: PAINT_BAND }]}
        />
      </View>
      {/* Never seen or read: measures the longest words at the current text size. */}
      <View
        style={styles.measure}
        pointerEvents="none"
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        onLayout={(event: LayoutChangeEvent) => setLongest(event.nativeEvent.layout.width)}
      >
        <MonoLabel variant={variant} numberOfLines={1}>
          {sizedTo}
        </MonoLabel>
      </View>
      <MonoLabel variant={variant} tone="onAccent" numberOfLines={1}>
        {words}
      </MonoLabel>
    </View>
  );
}

const styles = StyleSheet.create({
  // Its room in the row, the paint as it shows: the words at its start, or its end from the right.
  shown: { alignSelf: "stretch", justifyContent: "center", minHeight: STAGE_LABEL_ROW },
  toRight: { alignItems: "flex-end" },
  // Out past the page's inset and off the edge, up to the row's top; the band's foot cut away.
  crop: {
    position: "absolute",
    top: -STAGE_LABEL_LIFT,
    height: STAGE_LABEL_ROW,
    overflow: "hidden",
  },
  // The stroke turned round: its dry start at the right edge, its tail before the words.
  mirrored: { transform: [{ scaleX: -1 }] },
  measure: { position: "absolute", opacity: 0 },
});
