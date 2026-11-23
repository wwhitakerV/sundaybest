import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { X } from "lucide-react-native";

import { space } from "@/theme";
import { Divider } from "@/ui/atoms/Divider";
import { HeaderIconButton } from "@/ui/atoms/HeaderIconButton";
import { ScrollScreen } from "@/ui/organisms/ScrollScreen";
import { DisplayTitle } from "@/ui/typography/DisplayTitle";
import { MonoLabel } from "@/ui/typography/MonoLabel";
import { SFProBody } from "@/ui/typography/SFProBody";
import { PaintedWords } from "./PaintedWords";
import type { QuickCheckLaunch as Launch } from "../logic/quick-check-launch";

export type QuickCheckLaunchProps = {
  launch: Launch;
  /** Start, in the dock: disabled while the day's study isn't done. */
  start: ReactNode;
  onClose: () => void;
};

/**
 * The Quick Check before it's started: "QUICK CHECK" on the SundayBest paint
 * bleeding in from the left, its questions and minutes as the title, how many come from
 * the sermon and from Scripture as two large numerals, the passages it draws
 * on, and how it runs — never a question's wording — and, for an attempt
 * under way, how far it's got ("4 of 10 answered"). One screen on every
 * iPhone; Start (or Continue) at the foot — locked, it says what's left
 * ("Finish Pray to unlock").
 */
export function QuickCheckLaunch({ launch, start, onClose }: QuickCheckLaunchProps) {
  return (
    // Fits every iPhone with its usual rows; on the smallest, a part-done attempt's extra row
    // scrolls a little rather than being cut off.
    <ScrollScreen
      testID="quick-check-screen"
      header={
        <HeaderIconButton
          testID="quick-check-close-button"
          icon={X}
          accessibilityLabel="Close"
          onPress={onClose}
        />
      }
      footer={start}
    >
      <View testID="quick-check-intro" style={styles.page}>
        <View style={styles.heading}>
          <PaintedWords words="QUICK CHECK" side="left" />
          <DisplayTitle variant="page" accessibilityRole="header">
            {launch.title.join("\n")}
          </DisplayTitle>
        </View>
        <View style={styles.covers}>
          {launch.stats.length > 0 && <LaunchStats stats={launch.stats} />}
          <LaunchFacts facts={launch.facts} />
        </View>
      </View>
    </ScrollScreen>
  );
}

/** Where its questions come from: each count large, over what it counts, side by side. */
function LaunchStats({ stats }: { stats: Launch["stats"] }) {
  return (
    <View style={styles.stats}>
      {stats.map(({ key, value, label }) => (
        <View key={key} testID={`quick-check-stat-${key}`} style={styles.stat}>
          <DisplayTitle>{value}</DisplayTitle>
          <MonoLabel variant="labelTracked" tone="textMuted" numberOfLines={1}>
            {label.toUpperCase()}
          </MonoLabel>
        </View>
      ))}
    </View>
  );
}

/**
 * Its facts as a spec sheet: a hairline over each, the label in tracked grey
 * capitals on its own line and its value in ink under it, the full width —
 * so a long value fits the narrowest iPhone, and the eye reads straight down.
 */
function LaunchFacts({ facts }: { facts: Launch["facts"] }) {
  return (
    <View>
      {facts.map(({ key, label, value }) => (
        <View key={key} testID={`quick-check-fact-${key}`}>
          <Divider />
          <View style={styles.fact}>
            <MonoLabel variant="labelTracked" tone="textMuted" numberOfLines={1}>
              {label.toUpperCase()}
            </MonoLabel>
            {/* On its own line under its label, the full width: two lines at most. */}
            <SFProBody tone="text" numberOfLines={2}>
              {value}
            </SFProBody>
          </View>
        </View>
      ))}
    </View>
  );
}

/**
 * From the paint to the title: where the status line was (an 18pt row and its 12pt gap) as well
 * as the paint's own 12pt, so the title stays where it was.
 */
const EYEBROW_TO_TITLE = 42;

const styles = StyleSheet.create({
  // Down from under the header, in two blocks: what it is, then what it covers. The dock keeps
  // Start at the foot.
  page: { paddingTop: space[24], gap: space[32] },
  heading: { gap: EYEBROW_TO_TITLE },
  covers: { gap: space[20] },
  stats: { flexDirection: "row", gap: space[24] },
  stat: { flex: 1, gap: space[4] },
  // Its label, then its value, with room between: the label reads as a heading, not a run-on.
  fact: { gap: space[6], paddingVertical: space[8] },
});
