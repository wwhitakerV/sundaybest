import { StyleSheet, View } from "react-native";

import type { StudyScripture } from "../types";
import { PassageCard, PassageHeading } from "@/entities/scripture";
import { space } from "@/theme";
import { StudyFollow } from "./StudyFollow";
import { StudyKicker } from "./StudyKicker";
import { StudyEnter } from "./StudyEnter";
import { MonoLabel } from "@/ui/typography/MonoLabel";
import { Span } from "@/ui/typography/Span";

export type ScriptureStepProps = {
  dayNumber: number;
  passage: StudyScripture;
  /** Which of the day's passages this is, and how many it reads. */
  order: number;
  total: number;
  /** Opens Bible translation from the passage's pill. */
  onChangeTranslation: () => void;
};

/**
 * Daily Study's Scripture step: one of the day's passages, in its
 * translation, verse by verse — a page each, counted as Reflect's questions
 * are ("Scripture 1 of 2") when the day reads more than one.
 */
export function ScriptureStep({
  dayNumber,
  passage,
  order,
  total,
  onChangeTranslation,
}: ScriptureStepProps) {
  return (
    <View testID="study-scripture-body" style={styles.body}>
      {/* Only to count the day's passages: the step tracker already says it's Scripture. */}
      {total > 1 && <StudyKicker dayNumber={dayNumber} label={`Scripture ${order} of ${total}`} />}
      <StudyEnter order={1}>
        <PassageHeading
          reference={passage.reference}
          translation={passage.translation}
          onChangeTranslation={onChangeTranslation}
        />
      </StudyEnter>
      <StudyFollow>
        <PassageCard testID="study-scripture-verses">
          {passage.verses.map((verse) => (
            <Span key={verse.number}>
              <MonoLabel variant="emphasis">{`${verse.number} `}</MonoLabel>
              {`${verse.text} `}
            </Span>
          ))}
        </PassageCard>
      </StudyFollow>
    </View>
  );
}

const styles = StyleSheet.create({
  body: { gap: space[16] },
});
