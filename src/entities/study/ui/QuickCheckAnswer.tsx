import { StyleSheet, View } from "react-native";
import { Check, X } from "lucide-react-native";

import { radius, space, useTheme } from "@/theme";
import { SFProBody } from "@/ui/typography/SFProBody";

/** The quiz's answer row, as it was drawn checked: its corner, and its mark's disc. */
const RADIUS = radius[28];
const DISC = 36;
const MARK = 18;
const MARK_STROKE = 3;

export type QuickCheckAnswerProps = {
  text: string;
  /** The correct answer (green, a check) — or the reader's wrong one (amber, a cross). */
  correct: boolean;
  testID: string;
};

/**
 * One answer to a finished Quick Check question, drawn as the quiz drew it
 * once checked: the correct one on green with a check, a wrong pick on amber
 * with a cross. Flat on the page, never raised: it's read, not pressed.
 */
export function QuickCheckAnswer({ text, correct, testID }: QuickCheckAnswerProps) {
  const theme = useTheme();
  const Mark = correct ? Check : X;
  const ink = correct ? theme.colors.correct : theme.colors.incorrect;
  return (
    <View
      testID={testID}
      accessible
      accessibilityLabel={`${correct ? "Correct answer" : "Your answer"}: ${text}`}
      style={[
        styles.row,
        {
          backgroundColor: correct ? theme.colors.correctSurface : theme.colors.incorrectSurface,
          borderColor: correct ? theme.colors.correctBorder : theme.colors.incorrectBorder,
        },
      ]}
    >
      <View style={[styles.disc, { backgroundColor: ink }]}>
        <Mark size={MARK} color={theme.colors.onControlPrimary} strokeWidth={MARK_STROKE} />
      </View>
      <SFProBody variant="bodyLoose" style={styles.text}>
        {text}
      </SFProBody>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    borderWidth: 1,
    borderRadius: RADIUS,
    flexDirection: "row",
    alignItems: "center",
    gap: space[16],
    paddingVertical: space[18],
    paddingLeft: space[20],
    paddingRight: space[24],
  },
  disc: {
    width: DISC,
    height: DISC,
    borderRadius: DISC / 2,
    alignItems: "center",
    justifyContent: "center",
  },
  text: { flex: 1 },
});
