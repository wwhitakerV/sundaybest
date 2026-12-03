import type { ReactNode } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { ChevronRight } from "lucide-react-native";

import { iconSize, space, useTheme } from "@/theme";
import { progressSpacing } from "./progress-spacing";
import { MonoLabel } from "@/ui/typography/MonoLabel";
import { SFProBody } from "@/ui/typography/SFProBody";

export type ProgressEntryProps = {
  /** "DAY 3 · ROMANS 5:1–5" — or the day's standing ("DAY 2 · READY TO TAKE"); none, none drawn. */
  label?: string;
  /** The label in red, for something waiting to be done. */
  labelTone?: "textSupporting" | "accent";
  /** Its main line — a title, a question, a book — always whole. */
  main: string;
  /** Its main line's face: `bodyLoose`, or `bodyStrong` for what a list is scanned by. */
  mainVariant?: "bodyLoose" | "bodyStrong";
  /** A short fact at the right of its main line: "4 passages". */
  aside?: string;
  /** Quiet, for something not open yet. */
  quiet?: boolean;
  /** What it shows: a capsule and score, what was written, a passage's words. */
  body?: ReactNode;
  /** A quieter last line: "+ 2 notes", "4 passages". */
  meta?: string;
  /** At its end, in the chevron's place: a button, or a lock. */
  trailing?: ReactNode;
  /** Opened from a tap anywhere on it; without, it's only read. */
  onOpen?: () => void;
  testID: string;
};

/**
 * One entry on a Progress list, the same on all three — its label in tracked
 * capitals, its main line whole, what it shows, and a quieter last line —
 * read top to bottom, straight on the page, a chevron at its end when it opens.
 */
export function ProgressEntry({
  label,
  labelTone = "textSupporting",
  main,
  mainVariant = "bodyLoose",
  aside,
  quiet = false,
  body,
  meta,
  trailing,
  onOpen,
  testID,
}: ProgressEntryProps) {
  const theme = useTheme();
  const end =
    trailing ??
    (onOpen && (
      <ChevronRight
        size={iconSize.chevron}
        color={theme.colors.textSupporting}
        strokeWidth={theme.icon.strokeWidthStrong}
      />
    ));
  const content = (
    <>
      <View style={styles.words}>
        {label !== undefined && (
          <MonoLabel
            variant="labelTracked"
            tone={labelTone}
            numberOfLines={1}
            style={[styles.caps, styles.label]}
          >
            {label}
          </MonoLabel>
        )}
        <View style={styles.mainRow}>
          <SFProBody
            variant={mainVariant}
            tone={quiet ? "textSupporting" : "text"}
            style={styles.main}
          >
            {main}
          </SFProBody>
          {aside !== undefined && (
            <SFProBody variant="rowDetail" tone="textSupporting" testID={`${testID}-aside`}>
              {aside}
            </SFProBody>
          )}
        </View>
        {body !== undefined && <View style={styles.body}>{body}</View>}
        {meta !== undefined && (
          <SFProBody variant="rowDetail" tone="textSupporting" style={styles.meta}>
            {meta}
          </SFProBody>
        )}
      </View>
      {end}
    </>
  );
  return onOpen ? (
    <Pressable testID={testID} accessibilityRole="button" onPress={onOpen} style={styles.entry}>
      {content}
    </Pressable>
  ) : (
    <View testID={testID} style={styles.entry}>
      {content}
    </View>
  );
}

const styles = StyleSheet.create({
  // More room around an entry than inside it: each reads as its own block.
  entry: {
    flexDirection: "row",
    alignItems: "center",
    gap: space[12],
    paddingVertical: progressSpacing.entry,
  },
  words: { flex: 1 },
  caps: { textTransform: "uppercase" },
  // The label over its main line; with no label, the main line leads.
  label: { marginBottom: progressSpacing.label },
  mainRow: { flexDirection: "row", alignItems: "baseline", gap: space[12] },
  main: { flex: 1 },
  body: { marginTop: progressSpacing.body },
  meta: { marginTop: progressSpacing.meta },
});
