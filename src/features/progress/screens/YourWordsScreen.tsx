import { StyleSheet } from "react-native";
import { ArrowLeft, NotebookPen, Search } from "lucide-react-native";

import { space } from "@/theme";
import { HeaderIconButton } from "@/ui/atoms/HeaderIconButton";
import { ScreenHeader } from "@/ui/molecules/ScreenHeader";
import { Skeleton } from "@/ui/molecules/Skeleton";
import { SkeletonLines } from "@/ui/molecules/SkeletonLines";
import { KEYBOARD_BAR_ROOM } from "@/ui/organisms/KeyboardBar";
import { ListScreen } from "@/ui/organisms/ListScreen";
import { ListSearchBar } from "@/ui/organisms/ListSearchBar";
import { ScreenLoadError } from "@/ui/organisms/ScreenLoadError";
import { SFProBody } from "@/ui/typography/SFProBody";
import { PlanSection } from "../components/PlanSection";
import { ProgressEmpty } from "../components/ProgressEmpty";
import { ProgressHero } from "../components/ProgressHero";
import { ReflectionRow } from "../components/ReflectionRow";
import { useYourWords } from "../hooks/use-your-words";
import type { ReflectionSection } from "../logic/your-words";

/** The list's items: its picture, each plan's section, or a word in their place. */
type Item = { kind: "hero" } | { kind: "section"; section: ReflectionSection } | { kind: "note" };

/**
 * Your words, from Progress: the Bible in red where the reader has written,
 * then what's written — kept on this phone — under each plan, by day. A row
 * opens its reflection. From two, a search in the header.
 */
export function YourWordsScreen() {
  const view = useYourWords();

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

  const items: Item[] = [
    { kind: "hero" },
    ...(view.loading || view.empty || view.noMatch
      ? [{ kind: "note" } as const]
      : view.sections.map((section) => ({ kind: "section", section }) as const)),
  ];

  return (
    <ListScreen<Item>
      testID="your-words-screen"
      keyboardDismissMode="on-drag"
      header={
        <ScreenHeader
          testID="your-words-header"
          title="Your words"
          left={
            <HeaderIconButton
              testID="your-words-back-button"
              icon={ArrowLeft}
              accessibilityLabel="Back"
              onPress={view.back}
            />
          }
          {...(view.searchable &&
            !view.searching && {
              right: (
                <HeaderIconButton
                  testID="your-words-search-button"
                  icon={Search}
                  accessibilityLabel="Search your reflections"
                  onPress={view.openSearch}
                />
              ),
            })}
        />
      }
      {...(view.searching && {
        overlay: (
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
      data={items}
      keyExtractor={(item) => (item.kind === "section" ? item.section.planId : item.kind)}
      itemType={(item) => item.kind}
      gap={space[24]}
      contentStyle={[
        styles.list,
        view.searching && { paddingBottom: space[40] + KEYBOARD_BAR_ROOM },
      ]}
      renderItem={({ item }) =>
        item.kind === "hero" ? (
          <ProgressHero
            testID="your-words"
            marks={view.marks}
            caption={view.caption}
            accessibilityLabel="Your reflections across the Bible"
          />
        ) : item.kind === "section" ? (
          <PlanSection
            testID={`your-words-plan-${item.section.planId}`}
            title={item.section.title}
            thumbnailUrl={item.section.thumbnailUrl}
          >
            {item.section.rows.map((row) => (
              <ReflectionRow
                key={row.id}
                testID={`your-words-reflection-${row.id}`}
                row={row}
                onOpen={() => view.open(row.id)}
              />
            ))}
          </PlanSection>
        ) : view.loading ? (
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
        ) : (
          <SFProBody variant="reading" tone="textInactive" testID="your-words-no-match">
            {`Nothing matches “${view.noMatch ?? ""}”.`}
          </SFProBody>
        )
      }
    />
  );
}

const styles = StyleSheet.create({
  list: { paddingBottom: space[40] },
  pending: { gap: space[16] },
});
