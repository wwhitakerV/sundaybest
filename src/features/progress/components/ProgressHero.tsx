import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";

import { BibleLines, type BibleMark } from "@/entities/scripture";
import { space } from "@/theme";
import { SFProBody } from "@/ui/typography/SFProBody";

export type ProgressHeroProps = {
  /** The Bible's marks — or, for a page whose picture is its own (The Word's map), `picture`. */
  marks?: ReadonlyMap<string, readonly BibleMark[]>;
  picture?: ReactNode;
  /** How to read the picture, in one short line over it. */
  description?: string;
  /** The facts under it, as written ("14 reflections · on this phone") — none, none shown. */
  caption: string | null;
  /** The picture as VoiceOver reads it. */
  accessibilityLabel: string;
  testID: string;
};

const NO_MARKS: ReadonlyMap<string, readonly BibleMark[]> = new Map();

/**
 * A Progress page's picture: the whole Bible, always, marked in the page's
 * own colour where the reader has been — what they remembered, or wrote —
 * and what it adds up to, as a fact, under it. The same on each page, so
 * they read as one family.
 */
export function ProgressHero({
  marks = NO_MARKS,
  picture,
  description,
  caption,
  accessibilityLabel,
  testID,
}: ProgressHeroProps) {
  return (
    <View style={styles.hero}>
      {description !== undefined && (
        <SFProBody variant="bodyLoose" tone="textSupporting" testID={`${testID}-description`}>
          {description}
        </SFProBody>
      )}
      <View style={styles.picture}>
        {picture ?? (
          <BibleLines
            testID={`${testID}-bible`}
            marks={marks}
            accessibilityLabel={accessibilityLabel}
          />
        )}
        {caption !== null && (
          <SFProBody variant="rowDetail" tone="textSupporting" testID={`${testID}-caption`}>
            {caption}
          </SFProBody>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  // The page's line well clear of its picture; the picture and its facts together.
  hero: { gap: space[24], paddingBottom: space[8] },
  picture: { gap: space[12] },
});
