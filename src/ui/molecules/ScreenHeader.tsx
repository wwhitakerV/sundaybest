import { type ReactNode } from "react";
import { StyleSheet, View } from "react-native";

import { HeaderSideContext } from "../header-entrance/header-side";
import { controlHeight, space } from "@/theme";
import { SFProTitle } from "@/ui/typography/SFProTitle";

const MIN_HEIGHT = controlHeight.header;
const GAP = space[12];

export type ScreenHeaderProps = {
  /** Centered title. A plain string renders with the standard `navTitle` role. */
  title: string;
  /** A last part of the title set in the accent — "this one, now" ("Day 1 · Today"). */
  titleAccent?: string;
  /** The title's ink: the chrome's grey, or `text` for a page whose title names what's on it (Plan Detail's day). */
  titleTone?: "chromeTitle" | "text";
  /** Left slot — typically a `HeaderIconButton` (back or close). */
  left?: ReactNode;
  /** Right slot — typically a `HeaderIconButton` or a step-count `Text`. */
  right?: ReactNode;
  testID?: string;
};

/**
 * The standard header row: left slot, centered title, right slot. No
 * border or background of its own — every screen sits directly on the
 * page background, matching the design's "no explicit header background
 * separate from screen" rule.
 *
 * Tells each slot which side it's on (`useHeaderSide`), so a button arrives
 * from its own edge.
 */
export function ScreenHeader({
  title,
  titleAccent,
  titleTone = "chromeTitle",
  left,
  right,
  testID,
}: ScreenHeaderProps) {
  return (
    <View testID={testID} style={styles.row}>
      <View style={styles.side}>
        <HeaderSideContext.Provider value="leading">{left}</HeaderSideContext.Provider>
      </View>
      <SFProTitle variant="nav" tone={titleTone} style={styles.title} numberOfLines={1}>
        {title}
        {titleAccent && (
          <SFProTitle variant="nav" tone="accent">
            {titleAccent}
          </SFProTitle>
        )}
      </SFProTitle>
      <View style={[styles.side, styles.sideEnd]}>
        <HeaderSideContext.Provider value="trailing">{right}</HeaderSideContext.Provider>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: MIN_HEIGHT,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: GAP,
  },
  // Both sides share the room equally, however wide their buttons, so the title sits at the
  // screen's exact centre — as iOS centres a navigation title.
  side: {
    flex: 1,
    minWidth: 49,
    alignItems: "flex-start",
  },
  sideEnd: {
    alignItems: "flex-end",
  },
  title: {
    flexShrink: 1,
    textAlign: "center",
  },
});
