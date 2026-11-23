import { StyleSheet, View } from "react-native";

import { space } from "@/theme";
import { AccentRule } from "@/ui/atoms/AccentRule";
import { MonoLabel } from "@/ui/typography/MonoLabel";
import { SerifBody } from "@/ui/typography/SerifBody";
import { SerifTitle } from "@/ui/typography/SerifTitle";
import { SFProBody } from "@/ui/typography/SFProBody";
import type { PlanAboutLook } from "../logic/plan-about";
import { TakeawayDeck } from "./TakeawayDeck";

export type PlanAboutProps = PlanAboutLook & {
  /** One part alone, under a heading of its own (a plan page's drawer): no heading of the part's. */
  only?: "overview" | "scriptures" | "takeaways";
  testID?: string;
};

/**
 * About this plan, in its sheet, set as a magazine feature: an accent rule
 * and the serif heading; the overview's first paragraph as a standfirst and
 * the rest under it, in ink; the Scriptures the sermon references as one line
 * of references; and the key takeaways dealt one to a card, swiped through
 * one at a time.
 */
export function PlanAbout({ overview, scriptures, takeaways, only, testID }: PlanAboutProps) {
  if (only === "overview") return <Overview overview={overview} testID={testID} headed={false} />;
  if (only === "scriptures") {
    return <Scriptures scriptures={scriptures} testID={testID} headed={false} />;
  }
  if (only === "takeaways") return <TakeawayDeck takeaways={takeaways} testID={testID} />;
  return (
    <View testID={testID} style={styles.about}>
      <Overview overview={overview} testID={testID} />
      {scriptures.length > 0 && <Scriptures scriptures={scriptures} testID={testID} />}
      <Takeaways takeaways={takeaways} testID={testID} />
    </View>
  );
}

/** The opener: the rule, the heading, the standfirst, then the rest of the overview. */
function Overview({
  overview,
  testID,
  headed = true,
}: {
  overview: readonly string[];
  testID?: string | undefined;
  /** Its rule and heading — left out under a drawer's own. */
  headed?: boolean;
}) {
  const [standfirst, ...rest] = overview;

  return (
    <View style={styles.overview}>
      {headed && <AccentRule testID={testID && `${testID}-rule`} />}
      {headed && <SerifTitle accessibilityRole="header">About this plan</SerifTitle>}
      {standfirst !== undefined && (
        <SerifBody variant="standfirst" tone="text" testID={testID && `${testID}-standfirst`}>
          {standfirst}
        </SerifBody>
      )}
      {rest.map((paragraph) => (
        <SFProBody variant="reading" tone="text" key={paragraph}>
          {paragraph}
        </SFProBody>
      ))}
    </View>
  );
}

/** A list's small tracked label, with how many it holds beside it in the accent. */
function SectionLabel({
  label,
  count,
  testID,
}: {
  label: string;
  count?: number;
  testID?: string | undefined;
}) {
  return (
    <View style={styles.labelRow}>
      <MonoLabel variant="labelTracked" tone="textMuted" style={styles.label}>
        {label}
      </MonoLabel>
      {count !== undefined && (
        <MonoLabel variant="labelTracked" tone="accent" testID={testID}>
          {String(count)}
        </MonoLabel>
      )}
    </View>
  );
}

/** The Scriptures the sermon references, in the sermon's order, as one line in tracked capitals. */
function Scriptures({
  scriptures,
  testID,
  headed = true,
}: {
  scriptures: readonly string[];
  testID?: string | undefined;
  /** Its label and count — left out under a drawer's own heading. */
  headed?: boolean;
}) {
  return (
    <View testID={testID && `${testID}-scriptures`} style={styles.list}>
      {headed && (
        <SectionLabel
          label="Scriptures referenced"
          count={scriptures.length}
          testID={testID && `${testID}-scriptures-count`}
        />
      )}
      {/* Read, not pressed: one line of references, no chips — an outline would say it does something. */}
      <MonoLabel variant="labelTracked" tone="text" testID={testID && `${testID}-scripture`}>
        {scriptures.join(" · ").toUpperCase()}
      </MonoLabel>
    </View>
  );
}

/** The key takeaways, dealt one to a card (`TakeawayDeck`). */
function Takeaways({
  takeaways,
  testID,
}: {
  takeaways: readonly string[];
  testID?: string | undefined;
}) {
  return (
    <View testID={testID && `${testID}-takeaways`} style={styles.list}>
      <SectionLabel label="Key takeaways" />
      <TakeawayDeck takeaways={takeaways} testID={testID} />
    </View>
  );
}

const styles = StyleSheet.create({
  about: { gap: space[40] },
  overview: { gap: space[16] },
  list: { gap: space[14] },
  labelRow: { flexDirection: "row", alignItems: "baseline", gap: space[8] },
  label: { textTransform: "uppercase" },
});
