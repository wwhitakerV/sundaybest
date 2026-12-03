import { StyleSheet, View } from "react-native";

import { space } from "@/theme";
import { progressSpacing } from "./progress-spacing";
import { MonoLabel } from "@/ui/typography/MonoLabel";
import { SFProBody } from "@/ui/typography/SFProBody";
import type { BookPassage } from "../logic/word-book";
import { OpenDayLink } from "./OpenDayLink";

export type WordPassageProps = {
  passage: BookPassage;
  onOpenDay: () => void;
};

/**
 * One passage on its book's page, read as every entry on Progress is: its
 * day and reference as the label, its words whole in the reading face, and
 * the way back to that day last.
 */
export function WordPassage({ passage, onOpenDay }: WordPassageProps) {
  return (
    <View testID={`word-book-passage-${passage.key}`} style={styles.passage}>
      <MonoLabel variant="labelTracked" tone="textSupporting" style={styles.caps}>
        {passage.label}
      </MonoLabel>
      {passage.text === null ? (
        <SFProBody variant="reading" tone="textSupporting" style={styles.words}>
          Its words can&apos;t be shown here.
        </SFProBody>
      ) : (
        <SFProBody variant="reading" style={styles.words}>
          {`“${passage.text}”`}
        </SFProBody>
      )}
      <View style={styles.link}>
        <OpenDayLink
          testID={`word-book-passage-${passage.key}-open-day`}
          dayNumber={passage.dayNumber}
          onPress={onOpenDay}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  // As a list's entry: more room around it than inside it.
  passage: { paddingVertical: progressSpacing.entry },
  caps: { textTransform: "uppercase" },
  words: { marginTop: progressSpacing.label },
  link: { marginTop: space[4] },
});
