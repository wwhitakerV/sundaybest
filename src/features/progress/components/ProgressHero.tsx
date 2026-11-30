import { StyleSheet, View } from "react-native";

import { BibleLines, type BibleMark } from "@/entities/scripture";
import { space } from "@/theme";
import { MonoLabel } from "@/ui/typography/MonoLabel";

export type ProgressHeroProps = {
  marks: ReadonlyMap<string, readonly BibleMark[]>;
  /** The facts under it, in capitals ("14 REFLECTIONS · ON THIS PHONE") — none, none shown. */
  caption: string | null;
  /** The picture as VoiceOver reads it. */
  accessibilityLabel: string;
  testID: string;
};

/**
 * A Progress page's picture: the whole Bible, always, marked in the page's
 * own colour where the reader has been — what they remembered, or wrote —
 * and what it adds up to, as a fact, under it. The same on each page, so
 * they read as one family.
 */
export function ProgressHero({ marks, caption, accessibilityLabel, testID }: ProgressHeroProps) {
  return (
    <View style={styles.hero}>
      <BibleLines
        testID={`${testID}-bible`}
        marks={marks}
        accessibilityLabel={accessibilityLabel}
      />
      {caption !== null && (
        <MonoLabel
          testID={`${testID}-caption`}
          variant="labelTracked"
          tone="textSupporting"
          style={styles.caps}
        >
          {caption}
        </MonoLabel>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  hero: { gap: space[12], paddingBottom: space[8] },
  caps: { textTransform: "uppercase" },
});
