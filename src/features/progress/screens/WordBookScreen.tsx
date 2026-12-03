import { StyleSheet, View } from "react-native";
import { ArrowLeft } from "lucide-react-native";

import { useSharedValue } from "react-native-reanimated";

import { TranslationPill } from "@/entities/scripture";
import { usePinSections } from "@/hooks/use-pin-sections";
import { space } from "@/theme";
import { HeaderIconButton } from "@/ui/atoms/HeaderIconButton";
import { ScreenHeader } from "@/ui/molecules/ScreenHeader";
import { Skeleton } from "@/ui/molecules/Skeleton";
import { SkeletonLines } from "@/ui/molecules/SkeletonLines";
import { NotFoundScreen } from "@/ui/organisms/NotFoundScreen";
import { ScreenLoadError } from "@/ui/organisms/ScreenLoadError";
import { PinnedHead } from "@/ui/organisms/PinnedHead";
import { ScrollScreen } from "@/ui/organisms/ScrollScreen";
import { useHideTabBar } from "@/ui/organisms/tab-bar/tab-bar-accessory";
import { PlanFolio } from "../components/PlanFolio";
import { PlanSection } from "../components/PlanSection";
import { WordPassage } from "../components/WordPassage";
import { useWordBook } from "../hooks/use-word-book";

/**
 * A book's passages, from The Word: Back and the book's name, then each plan
 * it was read in — its folio first, as every Progress page has it — and its
 * passages by day, each its label, its words whole and the way back to its
 * day. No dock: a book is often read in more than one plan. The tab bar
 * steps away for it.
 */
export function WordBookScreen() {
  const view = useWordBook();
  const scrolled = useSharedValue(0);
  // Each plan's heading held at the top while its passages are in view.
  const pin = usePinSections();
  // A page to read: the tab bar steps away, so nothing sits under it.
  useHideTabBar(true);

  if (view.error) {
    return (
      <ScreenLoadError
        testID="word-book-load-error"
        title="Couldn't load this book"
        onRetry={view.retry}
        leave={{ label: "Back", onPress: view.back }}
      />
    );
  }
  if (view.missing) {
    return (
      <NotFoundScreen
        testID="word-book-not-found"
        title="Nothing read in this book"
        message="Passages you finish in a study show here."
        actionLabel="Back"
        onAction={view.back}
      />
    );
  }

  return (
    <ScrollScreen
      testID="word-book-screen"
      onScroll={(y) => scrolled.set(y)}
      held={view.groups.map((group) => (
        <PinnedHead
          key={group.key}
          testID={`word-book-pinned-${group.key}`}
          scrolled={scrolled}
          anchors={pin.anchorsFor(group.key)}
          title={
            <PlanFolio
              testID={`word-book-pinned-folio-${group.key}`}
              title={group.title}
              thumbnailUrl={group.thumbnailUrl}
              bare={group.bare}
            />
          }
          joins={[]}
        />
      ))}
      header={
        <ScreenHeader
          testID="word-book-header"
          title={view.title}
          left={
            <HeaderIconButton
              testID="word-book-back-button"
              icon={ArrowLeft}
              accessibilityLabel="Back"
              onPress={view.back}
            />
          }
          {...(view.translation !== null && {
            right: (
              <TranslationPill
                testID="word-book-translation"
                translation={view.translation}
                onPress={view.openTranslation}
              />
            ),
          })}
        />
      }
    >
      {view.loading ? (
        <Skeleton testID="word-book-pending" style={styles.page}>
          <SkeletonLines count={3} />
          <SkeletonLines count={3} />
        </Skeleton>
      ) : (
        <View onLayout={pin.on.container} style={styles.page}>
          {view.groups.map((group) => (
            <PlanSection
              key={group.key}
              testID={`word-book-plan-${group.key}`}
              title={group.title}
              thumbnailUrl={group.thumbnailUrl}
              bare={group.bare}
              onLayout={pin.on.section(group.key)}
              onHeadLayout={pin.on.head(group.key)}
            >
              {group.passages.map((passage) => (
                <WordPassage
                  key={passage.key}
                  passage={passage}
                  onOpenDay={() => view.openDay(passage.planId, passage.dayNumber)}
                />
              ))}
            </PlanSection>
          ))}
        </View>
      )}
    </ScrollScreen>
  );
}

const styles = StyleSheet.create({
  page: { gap: space[24] },
});
