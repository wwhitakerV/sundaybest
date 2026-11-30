import { StyleSheet, View } from "react-native";

import { QuickCheckReview } from "./QuickCheckReview";
import { space } from "@/theme";
import { MonoLabel } from "@/ui/typography/MonoLabel";
import type { QuizReviewItem } from "../logic/quiz-review";

export type QuickCheckEntryProps = {
  item: QuizReviewItem;
  testID: string;
};

const VERDICT = {
  correct: { words: "Correct", tone: "correct" },
  incorrect: { words: "Missed", tone: "incorrect" },
  unanswered: { words: "Not answered", tone: "text" },
} as const;

/**
 * One question of a finished Quick Check: its label line — number and
 * source, the grade opposite, in the one label style — over the question
 * reviewed as it is everywhere (`QuickCheckReview`): the question, the
 * answers as the quiz drew them, then why and its verse.
 */
export function QuickCheckEntry({ item, testID }: QuickCheckEntryProps) {
  const verdict = VERDICT[item.result];
  return (
    <View testID={testID} style={styles.entry}>
      <View style={styles.head}>
        <MonoLabel variant="labelTracked" tone="text" style={styles.kicker}>
          {`${item.number} · ${item.kicker}`}
        </MonoLabel>
        <MonoLabel
          variant="labelTracked"
          tone={verdict.tone}
          style={styles.caps}
          testID={`${testID}-verdict`}
        >
          {verdict.words}
        </MonoLabel>
      </View>
      <QuickCheckReview
        prompt={item.prompt}
        verse={item.verse}
        answer={item.truth}
        yours={item.yours}
        correct={item.result === "correct"}
        why={item.why}
        source={item.source}
        verseText={item.verseText}
        testID={testID}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  // More room between entries than inside one: each question reads as its own block.
  entry: { gap: space[12], paddingVertical: space[28] },
  head: { flexDirection: "row", alignItems: "center", gap: space[12] },
  kicker: { flex: 1, textTransform: "uppercase" },
  caps: { textTransform: "uppercase" },
});
