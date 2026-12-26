import { Fragment, type ReactNode } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { ChevronRight } from "lucide-react-native";

import { controlHeight, iconSize, radius, space, useTheme } from "@/theme";
import { Arrive } from "@/ui/arrival/Arrive";
import { Divider } from "@/ui/atoms/Divider";
import { SerifTitle } from "@/ui/typography/SerifTitle";
import { MonoLabel } from "@/ui/typography/MonoLabel";
import { SFProBody } from "@/ui/typography/SFProBody";
import type { TotalRow } from "../logic/totals";

/**
 * Each row's picture sits in this slot: small and fixed, a symbol of what the
 * row holds rather than a chart of it, so it never crowds the words.
 */
const PICTURE = { width: 32, height: 22 } as const;
/**
 * The Word's symbol: a few bars of varied heights — dark for days of study,
 * a lighter grey for the rest — against the card's grey.
 */
const BARS = [
  { height: 15, studied: true },
  { height: 9, studied: false },
  { height: 20, studied: true },
  { height: 7, studied: true },
  { height: 13, studied: false },
  { height: 17, studied: true },
] as const;
const BAR_WIDTH = 2;
/** Quick Check's symbol: answers in three rows of four — mostly right, some missed — in the results' green and red. */
const ANSWERS = [
  [true, true, false, true],
  [true, false, true, true],
  [true, true, true, false],
] as const;
const DOT = 6;
/** Your words' symbol: a few lines of writing, of uneven lengths, the last one short. */
const LINES = [32, 25, 16] as const;
const LINE_HEIGHT = 2;

export type ProgressRowsProps = {
  /** Each row's count as its title and the page it opens with a fact under it (`describeTotals`). */
  word: TotalRow;
  words: TotalRow;
  quickCheck: TotalRow;
  /** Over the rows, in tracked capitals: Progress's "PROGRESS TOTALS". None on Plan complete, which counts its plan. */
  heading?: string;
  /** Opens The Word, from its row. */
  onOpenWord: () => void;
  /** Opens Your words, from its row. */
  onOpenWords: () => void;
  /** Opens Quick Check, from its row. */
  onOpenQuickCheck: () => void;
  /**
   * On a page that arrives (`Arrive`): each row rises in on its own, one
   * after another, the first at this place in the page's cascade.
   */
  arriveFrom?: number;
};

/**
 * What the reader has gathered, in all, set as an editorial contents list —
 * no card, under its `heading` when it has one, a hairline between rows:
 * each led by its count in the serif, even at zero, one line under it — never
 * two — and a small symbol of it in a fixed slot: bars for the Word, lines of
 * writing for their words, Quick Check's right and missed as a grid of dots —
 * and Settings' chevron. Each row opens its page. On a page that arrives,
 * each comes in a beat after the one above (`arriveFrom`).
 */
export function ProgressRows({
  word,
  words,
  quickCheck,
  heading,
  onOpenWord,
  onOpenWords,
  onOpenQuickCheck,
  arriveFrom,
}: ProgressRowsProps) {
  const theme = useTheme();
  const rows: (TotalRow & { key: string; picture: ReactNode; onPress?: () => void })[] = [
    {
      key: "word",
      ...word,
      onPress: onOpenWord,
      picture: (
        <View style={styles.bars}>
          {BARS.map((bar, index) => (
            <View
              // A symbol's bars in a fixed order: a bar's place is its identity.
              key={`bar-${index}`}
              style={{
                width: BAR_WIDTH,
                height: bar.height,
                backgroundColor: bar.studied ? theme.colors.text : theme.colors.textMuted,
              }}
            />
          ))}
        </View>
      ),
    },
    {
      key: "words",
      ...words,
      onPress: onOpenWords,
      picture: (
        <View style={[styles.lines, { gap: space[4] }]}>
          {LINES.map((width, index) => (
            <View
              // A symbol's lines in a fixed order: a line's place is its identity.
              key={`line-${index}`}
              style={{
                width,
                height: LINE_HEIGHT,
                borderRadius: radius.pill,
                backgroundColor: theme.colors.text,
              }}
            />
          ))}
        </View>
      ),
    },
    {
      key: "quickCheck",
      ...quickCheck,
      onPress: onOpenQuickCheck,
      picture: (
        <View style={{ gap: space[2] }}>
          {ANSWERS.map((line, row) => (
            <View
              // A symbol's rows in a fixed order: a row's place is its identity.
              key={`answers-${row}`}
              style={styles.answers}
            >
              {line.map((right, column) => (
                <View
                  key={`answer-${row}-${column}`}
                  style={[
                    styles.dot,
                    {
                      borderRadius: radius.pill,
                      // Remembered green, missed amber, as the Quick Check page draws them.
                      backgroundColor: right ? theme.colors.correct : theme.colors.incorrect,
                    },
                  ]}
                />
              ))}
            </View>
          ))}
        </View>
      ),
    },
  ];

  return (
    <View testID="progress-rows">
      {heading && (
        <MonoLabel
          testID="progress-rows-heading"
          variant="labelTracked"
          tone="text"
          accessibilityRole="header"
          style={styles.heading}
        >
          {heading}
        </MonoLabel>
      )}
      {rows.map((row, index) => (
        <RowArrival
          key={row.key}
          rowKey={row.key}
          order={arriveFrom === undefined ? undefined : arriveFrom + index}
        >
          {index > 0 && <Divider />}
          <Pressable
            testID={`progress-row-${row.key}`}
            accessibilityRole={row.onPress ? "button" : undefined}
            disabled={!row.onPress}
            {...(row.onPress && { onPress: row.onPress })}
            style={[styles.row, { gap: space[16], paddingVertical: space[8] }]}
          >
            <View style={[styles.copy, { gap: space[2] }]}>
              <SerifTitle variant="stageCompact" numberOfLines={1}>
                {row.title}
              </SerifTitle>
              <SFProBody variant="rowDetail" tone="textSupporting" numberOfLines={1}>
                {row.line}
              </SFProBody>
            </View>
            <View style={styles.picture}>{row.picture}</View>
            <ChevronRight
              size={iconSize.chevron}
              color={theme.colors.textSupporting}
              strokeWidth={theme.icon.strokeWidthStrong}
            />
          </Pressable>
        </RowArrival>
      ))}
    </View>
  );
}

/** A row and the hairline over it: rising in at its `order` in the page's cascade, or simply there. */
function RowArrival({
  rowKey,
  order,
  children,
}: {
  rowKey: string;
  order: number | undefined;
  children: ReactNode;
}) {
  if (order === undefined) return <Fragment>{children}</Fragment>;
  return (
    <Arrive testID={`progress-row-${rowKey}-arrival`} from="below" order={order}>
      {children}
    </Arrive>
  );
}

const styles = StyleSheet.create({
  heading: { marginBottom: space[4] },
  row: { minHeight: controlHeight.row, flexDirection: "row", alignItems: "center" },
  copy: { flex: 1 },
  // Every symbol fills the slot's width, so their edges line up row to row.
  picture: { ...PICTURE, justifyContent: "center" },
  bars: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
    height: PICTURE.height,
  },
  lines: { alignItems: "flex-start" },
  answers: { flexDirection: "row", justifyContent: "space-between" },
  dot: { width: DOT, height: DOT },
});
