import { StyleSheet, View } from "react-native";

import { space } from "@/theme";
import { SerifTitle } from "@/ui/typography/SerifTitle";
import { Span } from "@/ui/typography/Span";
import { QuickCheckAnswer } from "./QuickCheckAnswer";
import { QuickCheckWhy } from "./QuickCheckWhy";

export type QuickCheckReviewProps = {
  prompt: string;
  /** A verse to finish, its correct word in the blank — or null for any other question. */
  verse: { before: string; answer: string; after: string } | null;
  /** The correct answer's words — null if they can't be named. */
  answer: string | null;
  /** What the reader chose — null if it went unanswered. */
  yours: string | null;
  correct: boolean;
  why: string | null;
  source: string | null;
  /** The words of `source`, when the page holds them. */
  verseText: string | null;
  testID: string;
};

/**
 * A finished Quick Check question, the same wherever it's reviewed (Day
 * complete, Progress): the question in the quiz's own question face — a
 * verse to finish whole, its word in green; then the answers as the quiz
 * drew them once checked, the reader's wrong one over the correct one; then
 * why, with the verse it rests on. Always in that order, always shown.
 */
export function QuickCheckReview({
  prompt,
  verse,
  answer,
  yours,
  correct,
  why,
  source,
  verseText,
  testID,
}: QuickCheckReviewProps) {
  return (
    <View style={styles.review}>
      <SerifTitle variant="quiz" testID={`${testID}-question`}>
        {verse ? (
          <>
            {verse.before}
            <Span tone="correct">{verse.answer}</Span>
            {verse.after}
          </>
        ) : (
          prompt
        )}
      </SerifTitle>
      <View style={styles.answers}>
        {!correct && yours !== null && (
          <QuickCheckAnswer text={yours} correct={false} testID={`${testID}-yours`} />
        )}
        {answer !== null && (
          <QuickCheckAnswer text={answer} correct testID={`${testID}-correct-answer`} />
        )}
      </View>
      <QuickCheckWhy why={why} source={source} verseText={verseText} testID={testID} />
    </View>
  );
}

const styles = StyleSheet.create({
  // The question, its answers, then why — a little more room before the teaching.
  review: { gap: space[24] },
  answers: { gap: space[12] },
});
