import { useState } from "react";
import { StyleSheet, View } from "react-native";

import { radius, useTheme } from "@/theme";
import { BIBLE_BOOKS, OLD_TESTAMENT_BOOKS, bookLineShare } from "../logic/bible-books";

/** The tallest line, Psalms: the picture's height. */
const LINES_HEIGHT = 100;
/** The break between the Testaments, in lines' widths. */
const TESTAMENT_GAP = 1.5;
/** A line's share of its column: the rest is the air between lines. */
const LINE_SHARE = 0.55;
/** As thin as a line gets on the narrowest phone. */
const LINE_LEAST = 2;

/** One part of a book's line: its tone, and its weight among the book's marks. */
export type BibleMark = { tone: "text" | "accent" | "correct" | "incorrect"; weight: number };

export type BibleLinesProps = {
  /** Each book marked, by name: its marks, filling its line from the foot up, in order. */
  marks: ReadonlyMap<string, readonly BibleMark[]>;
  /** The picture as VoiceOver reads it, whole. */
  accessibilityLabel: string;
  /** The picture's; each book's line is `-line-<book>`, its marks `-mark-<n>`. */
  testID: string;
};

/**
 * The Bible as 66 lines, Genesis to Revelation, each as tall as its book is
 * long — always all of them, faint until something marks them, so the
 * picture is whole on the first day and the hundredth. A book marked is
 * filled with its marks in their colours: what was read, written or
 * remembered there. A picture, not a control.
 */
export function BibleLines({ marks, accessibilityLabel, testID }: BibleLinesProps) {
  const theme = useTheme();
  const [width, setWidth] = useState(0);
  const column = width / (BIBLE_BOOKS.length + TESTAMENT_GAP);
  const lineWidth = Math.max(LINE_LEAST, column * LINE_SHARE);

  return (
    <View
      testID={testID}
      accessible
      accessibilityRole="image"
      accessibilityLabel={accessibilityLabel}
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
      style={styles.picture}
    >
      {width > 0 &&
        BIBLE_BOOKS.map((book, index) => {
          const gap = index >= OLD_TESTAMENT_BOOKS ? TESTAMENT_GAP : 0;
          const height = LINES_HEIGHT * bookLineShare(book.chapters);
          const bookMarks = marks.get(book.name) ?? [];
          const total = bookMarks.reduce((sum, mark) => sum + mark.weight, 0);
          return (
            <View
              key={book.name}
              testID={`${testID}-line-${book.name}`}
              style={[
                styles.line,
                {
                  left: (index + gap + 0.5) * column - lineWidth / 2,
                  width: lineWidth,
                  height,
                  backgroundColor: theme.colors.progressTrack,
                },
              ]}
            >
              {total > 0 &&
                bookMarks.map((mark, at) => (
                  <View
                    // Fixed marks, in a fixed order: their place is who they are.
                    key={at}
                    testID={`${testID}-line-${book.name}-mark-${at}`}
                    style={{
                      height: (height * mark.weight) / total,
                      backgroundColor: theme.colors[mark.tone],
                    }}
                  />
                ))}
            </View>
          );
        })}
    </View>
  );
}

const styles = StyleSheet.create({
  picture: { height: LINES_HEIGHT },
  // Each line stands on the picture's floor; its marks fill it from the foot up.
  line: {
    position: "absolute",
    bottom: 0,
    borderRadius: radius.pill,
    overflow: "hidden",
    flexDirection: "column-reverse",
  },
});
