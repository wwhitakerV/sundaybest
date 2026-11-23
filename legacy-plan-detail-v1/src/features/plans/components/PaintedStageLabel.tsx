import { useState } from "react";
import { StyleSheet, View, type LayoutChangeEvent } from "react-native";

import { space, useTheme } from "@/theme";
import { PaintStroke } from "@/ui/atoms/PaintStroke";
import { PAGE_INSET } from "@/ui/organisms/Screen";
import { MonoLabel } from "@/ui/typography/MonoLabel";

/** The paint's full height, before its foot is cropped: thick enough to carry the label. */
const PAINT_BAND = 31;
/** How much of the band's foot is cropped away: its ragged bottom edge, so it sits as a strip. */
const PAINT_CROP = 5;
/**
 * The height every stage's label row keeps, painted or not — the strip as it
 * shows — so the order never shifts when the stage you're on moves.
 */
export const STAGE_LABEL_ROW = PAINT_BAND - PAINT_CROP;
/** The label row's top padding: every label a point below the row's middle, on the paint's body. */
export const STAGE_LABEL_LIFT = space[2];
/** The longest label the order has: the paint is sized against it, so every label ends on it. */
const LONGEST_LABEL = "V · QUICK CHECK";
/** Its width at the default text size, until it's measured — the first frame is under the fade-in. */
const LONGEST_LABEL_GUESS = 124;
/** Past the longest label's end, so its last letter sits on solid paint, clear of the brush's tail. */
const PAINT_ROOM = 41;
/**
 * How far the paint runs off the screen's left edge: enough to cut its very
 * start, while its dry, broken edge still shows coming in, as on Home's
 * wordmark.
 */
const PAINT_BLEED = 17;

/**
 * The label of the stage you're on, in white tracked capitals on the
 * wordmark's own paint in SundayBest red, bleeding in from the screen's left
 * edge as Home's wordmark does: the one mark on the order that says what's
 * next. One width for every stage — the longest label ("V · QUICK CHECK")
 * and a little room — so the paint and its leader never move between stages;
 * the paint's tail ends there, its dry start coming in from the edge. Its
 * height is the wordmark band's, so it's drawn a little narrower than the
 * wordmark's proportions — never noticed on a brush stroke — and wider at
 * larger text sizes, to keep the words on it.
 */
export function PaintedStageLabel({ label }: { label: string }) {
  const theme = useTheme();
  const [longest, setLongest] = useState(LONGEST_LABEL_GUESS);
  const shown = longest + PAINT_ROOM;
  const width = shown + PAGE_INSET + PAINT_BLEED;

  return (
    <View style={[styles.shown, { width: shown }]}>
      <View style={[styles.crop, { left: shown - width, width }]}>
        <PaintStroke color={theme.colors.accent} style={{ width, height: PAINT_BAND }} />
      </View>
      {/* Never seen or read: measures the longest label at the current text size. */}
      <View
        style={styles.measure}
        pointerEvents="none"
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        onLayout={(event: LayoutChangeEvent) => setLongest(event.nativeEvent.layout.width)}
      >
        <MonoLabel variant="labelTracked" numberOfLines={1}>
          {LONGEST_LABEL}
        </MonoLabel>
      </View>
      <MonoLabel variant="labelTracked" tone="onAccent" numberOfLines={1}>
        {label}
      </MonoLabel>
    </View>
  );
}

const styles = StyleSheet.create({
  // Its room in the row (under the row's 2pt lift): the paint as it shows, so the leader starts
  // where the paint ends.
  shown: { alignSelf: "stretch", justifyContent: "center" },
  // Its tail at the room's end, its start out past the page's inset and off the edge, up to the
  // row's top; the band's foot cut away.
  crop: {
    position: "absolute",
    top: -STAGE_LABEL_LIFT,
    height: STAGE_LABEL_ROW,
    overflow: "hidden",
  },
  measure: { position: "absolute", opacity: 0 },
});
