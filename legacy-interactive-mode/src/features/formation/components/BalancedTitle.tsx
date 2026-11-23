import { useState } from "react";
import { StyleSheet, View } from "react-native";

import { DisplayTitle } from "@/ui/typography/DisplayTitle";
import { balancedLines } from "../logic/balanced-lines";

/** The most lines a title takes, and how far a title too long for them shrinks to fit. */
const TITLE = { lines: 4, leastScale: 0.6 };
/** Wide enough that nothing being measured ever wraps (points). */
const MEASURE_WIDTH = 4000;
/** Room kept spare, so a line measured to just fit never wraps when it's drawn (points). */
const SPARE = 2;
/** Measured after the words, to find a space's width: two of them and one. */
const SPACED = "x x";
const UNSPACED = "x";

export type BalancedTitleProps = {
  /** The title's words. */
  children: string;
  /** The room it has (points). */
  width: number;
};

/**
 * A title centred in the display face with its lines even, as iOS won't set
 * them: its words measured once, out of sight, one to a line, and the lines
 * broken where they balance (`balancedLines`). Until then, or if they can't
 * be, iOS's own breaks.
 */
export function BalancedTitle({ children, width }: BalancedTitleProps) {
  const words = children.trim().split(/\s+/);
  const [lines, setLines] = useState<string[] | null>(null);
  return (
    <View style={{ width }}>
      <View
        style={styles.measure}
        pointerEvents="none"
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        <DisplayTitle
          onTextLayout={(event) => {
            const measured = event.nativeEvent.lines.map((line) => line.width);
            if (measured.length !== words.length + 2) return;
            const space = measured[words.length]! - measured[words.length + 1]! * 2;
            setLines(
              balancedLines(words, measured.slice(0, words.length), space, width - SPARE, TITLE.lines),
            );
          }}
        >
          {[...words, SPACED, UNSPACED].join("\n")}
        </DisplayTitle>
      </View>
      <DisplayTitle
        accessibilityRole="header"
        accessibilityLabel={children}
        numberOfLines={TITLE.lines}
        adjustsFontSizeToFit
        minimumFontScale={TITLE.leastScale}
        style={styles.title}
      >
        {lines ? lines.join("\n") : children}
      </DisplayTitle>
    </View>
  );
}

const styles = StyleSheet.create({
  measure: { position: "absolute", width: MEASURE_WIDTH, height: 0, overflow: "hidden", opacity: 0 },
  title: { textAlign: "center" },
});
