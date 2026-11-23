import { StyleSheet } from "react-native";

import { space } from "@/theme";
import { MonoLabel } from "@/ui/typography/MonoLabel";
import { SerifBody } from "@/ui/typography/SerifBody";
import { Span } from "@/ui/typography/Span";

/** At most this long: the line reads at a glance. */
const LINES = 2;

/**
 * A line from the plan, labelled so it explains itself: what it is (`lead`:
 * "Reflect", "Takeaway"), whether it's the step waiting now (`now`), and its
 * words.
 */
export type Standfirst = { lead: string; now: boolean; text: string; quoted: boolean };

export type IssueStandfirstProps = { standfirst: Standfirst; testID: string };

/**
 * The line from the plan, as a magazine runs one in — the library's lead
 * and Plan Detail both: its label in tracked capitals and a colon — in the
 * accent when it's the step waiting, as the day it's on is; grey for its
 * takeaway — then its words in italic, two lines at most.
 */
export function IssueStandfirst({ standfirst, testID }: IssueStandfirstProps) {
  const { lead, now, text, quoted } = standfirst;
  return (
    <SerifBody
      testID={testID}
      variant="line"
      tone="text"
      numberOfLines={LINES}
      style={styles.standfirst}
    >
      <MonoLabel variant="labelTrackedStrong" tone={now ? "accent" : "textSupporting"}>
        {`${lead.toUpperCase()}: `}
      </MonoLabel>
      <Span italic>{quoted ? `“${text}”` : text}</Span>
    </SerifBody>
  );
}

const styles = StyleSheet.create({
  standfirst: { marginTop: space[4] },
});
