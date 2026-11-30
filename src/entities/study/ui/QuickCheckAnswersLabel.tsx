import { StyleSheet, type LayoutChangeEvent } from "react-native";

import { MonoLabel } from "@/ui/typography/MonoLabel";

export type QuickCheckAnswersLabelProps = {
  onLayout?: (event: LayoutChangeEvent) => void;
  testID: string;
};

/** "YOUR ANSWERS", over a finished Quick Check's questions — and its twin in the held heading. */
export function QuickCheckAnswersLabel({ onLayout, testID }: QuickCheckAnswersLabelProps) {
  return (
    <MonoLabel
      testID={testID}
      variant="labelTracked"
      tone="textMuted"
      style={styles.label}
      {...(onLayout && { onLayout })}
    >
      Your answers
    </MonoLabel>
  );
}

const styles = StyleSheet.create({
  label: { textTransform: "uppercase" },
});
