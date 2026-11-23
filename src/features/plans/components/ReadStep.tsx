import { StyleSheet, View } from "react-native";

import type { ApiReadingParagraph } from "@/core/api/contracts";
import type { StudyReading } from "../types";
import { SermonClipCard } from "@/entities/sermon";
import { StudyFollow } from "./StudyFollow";
import { StudyEnter } from "./StudyEnter";
import { space } from "@/theme";
import { formatDuration } from "@/utils/time/formatDuration";
import { DisplayTitle } from "@/ui/typography/DisplayTitle";
import { SerifTitle } from "@/ui/typography/SerifTitle";
import { SFProBody } from "@/ui/typography/SFProBody";
import { SFProTitle } from "@/ui/typography/SFProTitle";
import { splitReadingSections } from "../logic/reading-sections";

export type ReadStepProps = {
  reading: StudyReading;
  /** What the day's title means, in one short line written with it; none on an older plan. */
  summary: string | null;
  /** The day's passage — where the reading's Scripture study starts (its paragraph is headed by it). */
  passageReference: string;
};

/**
 * Daily Study's Read step: the day's title with its summary under it, as on
 * Plan Detail, then its reading, each paragraph beneath its own heading;
 * then — from the paragraph headed by the day's passage — its study under
 * "Scripture study", and where it comes from in the sermon. No eyebrow and
 * no "Devotion" heading: the step tracker says it's Devotion. A plan written before
 * headings reads as it always did.
 */
export function ReadStep({ reading, summary, passageReference }: ReadStepProps) {
  const { read, study } = splitReadingSections(reading.paragraphs, passageReference);

  return (
    <View testID="study-read-body" style={styles.body}>
      <StudyEnter order={1}>
        <View style={styles.titled}>
          <DisplayTitle>{reading.title}</DisplayTitle>
          {summary ? (
            <SFProBody tone="textSupporting" testID="study-read-summary">
              {summary}
            </SFProBody>
          ) : null}
        </View>
      </StudyEnter>
      <StudyFollow>
        <ReadSection paragraphs={read} testID="study-read-reading" />
        {study.length > 0 && (
          <ReadSection
            title="Scripture study"
            paragraphs={study}
            testID="study-read-scripture-study"
          />
        )}
        {reading.sermonClip && (
          <SermonClipCard playing={false} clock={formatDuration(reading.sermonClip.startSeconds)} />
        )}
      </StudyFollow>
    </View>
  );
}

/** One part of the reading, under its section heading if it has one: its paragraphs, each under its own. */
function ReadSection({
  title,
  paragraphs,
  testID,
}: {
  title?: string;
  paragraphs: readonly ApiReadingParagraph[];
  testID: string;
}) {
  return (
    <View testID={testID} style={styles.section}>
      {title && (
        <SerifTitle variant="title" accessibilityRole="header">
          {title}
        </SerifTitle>
      )}
      {paragraphs.map(({ heading, content }) => (
        <View key={`${heading ?? ""}${content}`} style={styles.paragraph}>
          {heading !== null && (
            <SFProTitle variant="step" testID="study-read-paragraph-heading">
              {heading}
            </SFProTitle>
          )}
          <SFProBody variant="reading" tone="textInactive">
            {content}
          </SFProBody>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  body: { gap: space[16] },
  // The title and its summary, as on Plan Detail.
  titled: { gap: space[12] },
  section: { gap: space[16] },
  paragraph: { gap: space[6] },
});
