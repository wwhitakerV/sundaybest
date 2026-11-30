import { StyleSheet } from "react-native";
import { ArrowLeft, ListChecks, Search } from "lucide-react-native";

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
import { ProgressEmpty } from "../components/ProgressEmpty";
import { PlanSection } from "../components/PlanSection";
import { ProgressHero } from "../components/ProgressHero";
import { QuickCheckDayRow } from "../components/QuickCheckDayRow";
import { useQuickChecksList } from "../hooks/use-quick-checks-list";
import type { QuickCheckSection } from "../logic/quick-check-list";

/** The list's items: its picture, each plan's section, or a word in their place. */
type Item = { kind: "hero" } | { kind: "section"; section: QuickCheckSection } | { kind: "note" };

/**
 * Quick Check, from Progress: the Bible with every Quick Check marked on it,
 * then each plan begun, its days in order — a day taken opens its review, a
 * day ready to take starts from here, a day waiting says so. From ten
 * Quick Checks, a search in the header, its field on the keyboard.
 */
export function QuickChecksScreen() {
  const view = useQuickChecksList();

  if (view.error) {
    return (
      <ScreenLoadError
        testID="quick-checks-load-error"
        title="Couldn't load your Quick Checks"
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
      testID="quick-checks-screen"
      // A swipe down with the keyboard up only puts the keyboard away.
      keyboardDismissMode="on-drag"
      header={
        <ScreenHeader
          testID="quick-checks-header"
          title="Quick Check"
          left={
            <HeaderIconButton
              testID="quick-checks-back-button"
              icon={ArrowLeft}
              accessibilityLabel="Back"
              onPress={view.back}
            />
          }
          {...(view.searchable &&
            !view.searching && {
              right: (
                <HeaderIconButton
                  testID="quick-checks-search-button"
                  icon={Search}
                  accessibilityLabel="Search your Quick Checks"
                  onPress={view.openSearch}
                />
              ),
            })}
        />
      }
      {...(view.searching && {
        overlay: (
          <ListSearchBar
            testID="quick-checks"
            label="Search your Quick Checks"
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
      // With the search open, the last plan ends clear of its bar.
      contentStyle={[
        styles.list,
        view.searching && { paddingBottom: space[40] + KEYBOARD_BAR_ROOM },
      ]}
      renderItem={({ item }) =>
        item.kind === "hero" ? (
          <ProgressHero
            testID="quick-checks"
            marks={view.marks}
            caption={view.caption}
            accessibilityLabel={`Your Quick Checks across the Bible${view.caption ? `: ${view.caption.toLowerCase()}` : ""}`}
          />
        ) : item.kind === "section" ? (
          <PlanSection
            testID={`quick-checks-plan-${item.section.planId}`}
            title={item.section.title}
            thumbnailUrl={item.section.thumbnailUrl}
          >
            {item.section.rows.map((row) => (
              <QuickCheckDayRow
                key={row.dayNumber}
                testID={`quick-checks-day-${row.dayNumber}`}
                row={row}
                onOpen={() => view.openReview(item.section.planId, row.dayNumber)}
                onStart={() => view.start(item.section.planId, row.dayNumber)}
              />
            ))}
          </PlanSection>
        ) : view.loading ? (
          <Skeleton testID="quick-checks-pending" style={styles.pending}>
            <SkeletonLines count={3} />
            <SkeletonLines count={3} />
          </Skeleton>
        ) : view.empty ? (
          <ProgressEmpty
            testID="quick-checks-empty"
            icon={ListChecks}
            title={view.empty.title}
            message={view.empty.message}
          />
        ) : (
          <SFProBody variant="reading" tone="textInactive" testID="quick-checks-no-match">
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
