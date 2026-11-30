import { StyleSheet, View } from "react-native";

import { PassageHeading } from "@/entities/scripture";
import { space } from "@/theme";
import { RuledSection } from "@/ui/molecules/RuledSection";
import { SerifBody } from "@/ui/typography/SerifBody";
import { SerifTitle } from "@/ui/typography/SerifTitle";
import { SFProBody } from "@/ui/typography/SFProBody";
import {
  QuickCheckAnswersLabel,
  QuickCheckResults,
  QuickCheckScore,
  type DayQuickCheck,
} from "@/entities/study";
import type { PinHandlers } from "@/hooks/use-pin-anchors";
import { SermonRow, type SermonRowProps } from "./SermonRow";

export type DayReviewProps = {
  passage: { reference: string; translation: string; verse: string | null };
  /** What was written for the day's reflection, from this phone — or null. */
  wrote: string | null;
  quickCheck: DayQuickCheck | null;
  upNext: { title: string; when: string } | null;
  onChangeTranslation: () => void;
  sermon: SermonRowProps["sermon"];
  /** Opens About this plan, from the sermon; none when the plan has no About. */
  onAbout?: () => void;
  /**
   * Where its Quick Check's parts are laid out, for its heading held as it
   * scrolls (`usePinAnchors`): the lines that join it are its score, then
   * "YOUR ANSWERS".
   */
  quickCheckPin?: PinHandlers;
};

/**
 * A finished day in review, below Day complete's first screen, set as a
 * magazine's sections (`RuledSection`): the sermon it came from, tapped for
 * About this plan; its passage and key verse whole;
 * what was written, whole; its Quick Check, every answer in the order asked; and
 * what's next. Its Quick Check's heading is held at the top as its answers
 * scroll by (`PinnedHead`, on the page).
 */
export function DayReview({
  passage,
  wrote,
  quickCheck,
  upNext,
  onChangeTranslation,
  sermon,
  onAbout,
  quickCheckPin,
}: DayReviewProps) {
  return (
    <View testID="day-complete-review" style={{ gap: space[40] }}>
      {onAbout && (
        <RuledSection testID="day-complete-sermon" title="THE SERMON">
          <SermonRow testID="day-complete-sermon-row" sermon={sermon} onPress={onAbout} />
        </RuledSection>
      )}
      <RuledSection testID="day-complete-passage" title="THE PASSAGE">
        <PassageHeading
          reference={passage.reference}
          translation={passage.translation}
          onChangeTranslation={onChangeTranslation}
        />
        {passage.verse && <SerifBody variant="scripture">{`“${passage.verse}”`}</SerifBody>}
      </RuledSection>
      {wrote && (
        <RuledSection testID="day-complete-wrote" title="YOU WROTE">
          <SerifBody variant="standfirst" tone="text">
            {wrote}
          </SerifBody>
        </RuledSection>
      )}
      {quickCheck && (
        <RuledSection
          testID="day-complete-quick-check"
          title={quickCheck.head}
          {...(quickCheckPin && {
            onLayout: quickCheckPin.section,
            onHeadLayout: quickCheckPin.head,
            onBodyLayout: quickCheckPin.body,
          })}
        >
          {/* The score and the list's name sit right in the body: each measured from there. */}
          <QuickCheckScore
            testID="day-complete-quick-check"
            score={quickCheck.score}
            dots={quickCheck.dots}
            {...(quickCheckPin?.joins[0] && { onLayout: quickCheckPin.joins[0] })}
          />
          <QuickCheckAnswersLabel
            testID="day-complete-results-answers-label"
            {...(quickCheckPin?.joins[1] && { onLayout: quickCheckPin.joins[1] })}
          />
          <QuickCheckResults
            testID="day-complete-results"
            items={quickCheck.review}
            style={styles.results}
          />
        </RuledSection>
      )}
      {upNext && (
        <RuledSection testID="day-complete-up-next" title="UP NEXT">
          <View style={{ gap: space[4] }}>
            <SerifTitle variant="stageCompact">{upNext.title}</SerifTitle>
            <SFProBody variant="rowDetail" tone="textSupporting">
              {upNext.when}
            </SFProBody>
          </View>
        </RuledSection>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  // The first question's own room is above it: "YOUR ANSWERS" sits 4pt over that, not the body's 16.
  results: { marginTop: -space[12] },
});
