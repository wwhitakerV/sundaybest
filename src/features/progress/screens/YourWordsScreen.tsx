import { StyleSheet } from "react-native";
import { NotebookPen, Search } from "lucide-react-native";

import { space } from "@/theme";
import { HeaderIconButton } from "@/ui/atoms/HeaderIconButton";
import { Skeleton } from "@/ui/molecules/Skeleton";
import { SkeletonLines } from "@/ui/molecules/SkeletonLines";
import { ListSearchBar } from "@/ui/organisms/ListSearchBar";
import { ScreenLoadError } from "@/ui/organisms/ScreenLoadError";
import { useHideTabBar } from "@/ui/organisms/tab-bar/tab-bar-accessory";
import { SFProBody } from "@/ui/typography/SFProBody";
import { Span } from "@/ui/typography/Span";
import { PlanFolio } from "../components/PlanFolio";
import { PlanSection } from "../components/PlanSection";
import { ProgressEmpty } from "../components/ProgressEmpty";
import { ProgressEntry } from "../components/ProgressEntry";
import { ProgressHero } from "../components/ProgressHero";
import { ProgressListPage } from "../components/ProgressListPage";
import { useYourWords } from "../hooks/use-your-words";
import { WORDS_DESCRIPTION } from "../logic/reflections";

/**
 * Your words, from Progress: the Bible in red where the reader has written,
 * then what's written — kept on this phone — under each plan, its heading
 * held at the top while it's in view, by day: each its question, a glimpse
 * of what was written, its day. An entry opens the reflection to re-read.
 * From two, a search; while it's open the tab bar steps away.
 */
export function YourWordsScreen() {
  const view = useYourWords();
  useHideTabBar(view.searching);

  if (view.error) {
    return (
      <ScreenLoadError
        testID="your-words-load-error"
        title="Couldn't load your words"
        onRetry={view.retry}
        leave={{ label: "Back", onPress: view.back }}
      />
    );
  }

  const note = view.loading ? (
    <Skeleton testID="your-words-pending" style={styles.pending}>
      <SkeletonLines count={3} />
      <SkeletonLines count={3} />
    </Skeleton>
  ) : view.empty ? (
    <ProgressEmpty
      testID="your-words-empty"
      icon={NotebookPen}
      title={view.empty.title}
      message={view.empty.message}
    />
  ) : view.noMatch ? (
    <SFProBody variant="reading" tone="textSupporting" testID="your-words-no-match">
      {`Nothing matches “${view.noMatch}”.`}
    </SFProBody>
  ) : undefined;

  return (
    <ProgressListPage
      testID="your-words-screen"
      title="Your words"
      onBack={view.back}
      {...(view.searchable &&
        !view.searching && {
          headerRight: (
            <HeaderIconButton
              testID="your-words-search-button"
              icon={Search}
              accessibilityLabel="Search your reflections"
              onPress={view.openSearch}
            />
          ),
        })}
      {...(view.searching && {
        searchBar: (
          <ListSearchBar
            testID="your-words"
            label="Search your reflections"
            words={view.search}
            onChange={view.setSearch}
            onLeave={view.leaveSearch}
            onClose={view.closeSearch}
          />
        ),
      })}
      hero={
        <ProgressHero
          testID="your-words"
          description={WORDS_DESCRIPTION}
          marks={view.marks}
          caption={view.caption}
          accessibilityLabel="Your reflections across the Bible"
        />
      }
      {...(note !== undefined && { note })}
      sections={view.sections.map((section) => ({
        id: section.planId,
        heading: (
          <PlanFolio
            testID={`your-words-pinned-folio-${section.planId}`}
            title={section.title}
            thumbnailUrl={section.thumbnailUrl}
          />
        ),
        render: (pin) => (
          <PlanSection
            testID={`your-words-plan-${section.planId}`}
            title={section.title}
            thumbnailUrl={section.thumbnailUrl}
            onLayout={pin.onLayout}
            onHeadLayout={pin.onHeadLayout}
          >
            {section.rows.map((row) => (
              <ProgressEntry
                key={row.id}
                testID={`your-words-reflection-${row.id}`}
                main={row.question}
                mainVariant="bodyStrong"
                body={
                  <SFProBody variant="reading" numberOfLines={2}>
                    <Span italic>{`“${row.answer}”`}</Span>
                  </SFProBody>
                }
                meta={row.meta}
                onOpen={() => view.open(row.id)}
              />
            ))}
          </PlanSection>
        ),
      }))}
    />
  );
}

const styles = StyleSheet.create({
  pending: { gap: space[16] },
});
