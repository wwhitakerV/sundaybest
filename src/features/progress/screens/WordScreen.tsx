import { StyleSheet } from "react-native";
import { BookOpen } from "lucide-react-native";

import { space } from "@/theme";
import { Skeleton } from "@/ui/molecules/Skeleton";
import { SkeletonLines } from "@/ui/molecules/SkeletonLines";
import { ScreenLoadError } from "@/ui/organisms/ScreenLoadError";
import { MonoLabel } from "@/ui/typography/MonoLabel";
import { SFProBody } from "@/ui/typography/SFProBody";
import { BibleMap } from "../components/BibleMap";
import { ProgressEmpty } from "../components/ProgressEmpty";
import { ProgressEntry } from "../components/ProgressEntry";
import { ProgressHero } from "../components/ProgressHero";
import { ProgressListPage } from "../components/ProgressListPage";
import { TestamentSection } from "../components/TestamentSection";
import { useWordView } from "../hooks/use-word-view";
import { WORD_DESCRIPTION } from "../logic/word-map";

/**
 * The Word, from Progress: the Bible as lines, dark where the reader has
 * been — pinched, dragged, a book tapped to open it — and under it the books
 * read, by Testament, its name held at the top while it's in view, each book
 * opening its passages.
 */
export function WordScreen() {
  const view = useWordView();

  if (view.error) {
    return (
      <ScreenLoadError
        testID="word-load-error"
        title="Couldn't load The Word"
        onRetry={view.retry}
        leave={{ label: "Back", onPress: view.back }}
      />
    );
  }

  const note = view.loading ? (
    <Skeleton testID="word-pending" style={styles.pending}>
      <SkeletonLines count={3} />
    </Skeleton>
  ) : view.empty ? (
    <ProgressEmpty
      testID="word-empty"
      icon={BookOpen}
      title={view.empty.title}
      message={view.empty.message}
    />
  ) : undefined;

  return (
    <ProgressListPage
      testID="word-screen"
      title="The Word"
      onBack={view.back}
      hero={
        <ProgressHero
          testID="word"
          description={WORD_DESCRIPTION}
          picture={
            <BibleMap
              testID="word-map"
              lines={view.lines}
              selected={null}
              onSelect={view.open}
              onTouching={view.holdBackSwipe}
            />
          }
          caption={view.caption}
          accessibilityLabel="The books you've read"
        />
      }
      {...(note !== undefined && { note })}
      sections={view.sections.map((section) => ({
        id: section.testament,
        heading: (
          <MonoLabel variant="labelTracked" tone="textSupporting" style={styles.caps}>
            {section.testament}
          </MonoLabel>
        ),
        render: (pin) => (
          <TestamentSection
            testID={`word-testament-${section.testament}`}
            title={section.testament}
            onLayout={pin.onLayout}
            onHeadLayout={pin.onHeadLayout}
          >
            {section.rows.map((row) => (
              <ProgressEntry
                key={row.book}
                testID={`word-book-${row.book}`}
                main={row.book}
                mainVariant="bodyStrong"
                aside={row.count}
                {...(row.body !== null && {
                  body: (
                    <SFProBody variant="reading" numberOfLines={4}>
                      {`“${row.body}”`}
                    </SFProBody>
                  ),
                })}
                meta={row.meta}
                onOpen={() => view.open(row.book)}
              />
            ))}
          </TestamentSection>
        ),
      }))}
    />
  );
}

const styles = StyleSheet.create({
  pending: { gap: space[16] },
  caps: { textTransform: "uppercase" },
});
