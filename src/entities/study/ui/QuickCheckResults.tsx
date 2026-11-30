import { Fragment } from "react";
import { View, type StyleProp, type ViewStyle } from "react-native";

import { Divider } from "@/ui/atoms/Divider";
import type { QuizReviewItem } from "../logic/quiz-review";
import { QuickCheckEntry } from "./QuickCheckEntry";

export type QuickCheckResultsProps = {
  items: readonly QuizReviewItem[];
  /** Layout only: where it sits under its label. */
  style?: StyleProp<ViewStyle>;
  testID: string;
};

/**
 * A finished Quick Check's questions, in order: every one reviewed as an
 * entry of its own (`QuickCheckEntry`), ruled from the next as the page's
 * sections are. Its label, "YOUR ANSWERS", is its screen's to set over it.
 */
export function QuickCheckResults({ items, style, testID }: QuickCheckResultsProps) {
  return (
    <View testID={testID} style={style}>
      {items.map((item, index) => (
        <Fragment key={item.id}>
          {index > 0 && <Divider />}
          <QuickCheckEntry item={item} testID={`${testID}-question-${item.id}`} />
        </Fragment>
      ))}
    </View>
  );
}
