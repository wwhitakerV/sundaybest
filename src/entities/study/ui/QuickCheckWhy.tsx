import { StyleSheet, View } from "react-native";

import { space, useTheme } from "@/theme";
import { MonoLabel } from "@/ui/typography/MonoLabel";
import { SFProBody } from "@/ui/typography/SFProBody";

/** The rule a quoted verse hangs from. */
const QUOTE_RULE = 2;

export type QuickCheckWhyProps = {
  /** Why the correct answer is right; null shows nothing. */
  why: string | null;
  /** The Scripture it rests on, cited; null cites nothing. */
  source: string | null;
  /** The words of `source`, quoted under the reason — or null, and the reference alone is cited. */
  verseText: string | null;
  /** Its question's: the section is `${testID}-why`, the quote `-verse`, the citation `-source`. */
  testID: string;
};

/**
 * Why a Quick Check's answer is correct — the teaching, not the grade: WHY,
 * then the reason in the reading face, then the verse it rests on in the
 * same face, hung from a rule, its reference under it. Labels are the
 * entry's one label style; everything is full ink, to be read.
 */
export function QuickCheckWhy({ why, source, verseText, testID }: QuickCheckWhyProps) {
  const theme = useTheme();
  if (why === null) return null;
  const citation = source !== null && <Label testID={`${testID}-source`}>{source}</Label>;
  return (
    <View testID={`${testID}-why`} style={styles.why}>
      <Label>Why</Label>
      <SFProBody variant="reading">{why}</SFProBody>
      {verseText === null ? (
        citation
      ) : (
        <View
          testID={`${testID}-verse`}
          style={[styles.quote, { borderLeftColor: theme.colors.divider }]}
        >
          <SFProBody variant="reading">{`“${verseText}”`}</SFProBody>
          {citation}
        </View>
      )}
    </View>
  );
}

function Label({ children, testID }: { children: string; testID?: string }) {
  return (
    <MonoLabel variant="labelTracked" tone="text" style={styles.caps} testID={testID}>
      {children}
    </MonoLabel>
  );
}

const styles = StyleSheet.create({
  why: { gap: space[8] },
  quote: {
    gap: space[8],
    marginTop: space[8],
    borderLeftWidth: QUOTE_RULE,
    paddingLeft: space[16],
  },
  caps: { textTransform: "uppercase" },
});
