import { useMemo } from "react";
import { StyleSheet, View } from "react-native";

import { typingFeedback } from "@/core/haptics/haptics";
import { space } from "@/theme";
import { RibbonText } from "@/ui/ribbon/RibbonText";
import { useRibbon } from "@/ui/ribbon/use-ribbon";
import { SerifBody } from "@/ui/typography/SerifBody";
import type { FacultyPage as Page } from "../logic/faculty-pages";

/** The room between a page's paragraphs. */
const PARAGRAPH_GAP = space[16];

export type WritingPageProps = {
  page: Page;
  /** Asked to go faster: a scroll while it's writing. */
  hurry: boolean;
  onWritten: () => void;
};

/** A page writing itself out, letter by letter, as the welcome's words do. Never simply there. */
export function WritingPage({ page, hurry, onWritten }: WritingPageProps) {
  const texts = useMemo(() => [...page], [page]);
  const ribbon = useRibbon(texts, {
    start: true,
    instant: false,
    hurry,
    onDone: onWritten,
    onLetter: typingFeedback,
  });
  return (
    <View style={styles.page}>
      {page.map((text, i) => (
        <RibbonText
          key={text}
          text={text}
          start={ribbon.starts.at(i) ?? 0}
          progress={ribbon.progress}
          kind="note"
        />
      ))}
    </View>
  );
}

/** A page already written, slid back to: its words simply there. */
export function WrittenPage({ page }: { page: Page }) {
  return (
    <View style={styles.page}>
      {page.map((text) => (
        <SerifBody key={text} variant="standfirst">
          {text}
        </SerifBody>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  page: { gap: PARAGRAPH_GAP },
});
