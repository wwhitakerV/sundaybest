import { StyleSheet } from "react-native";
import { ListChecks, Search } from "lucide-react-native";

import { space } from "@/theme";
import { HeaderIconButton } from "@/ui/atoms/HeaderIconButton";
import { Skeleton } from "@/ui/molecules/Skeleton";
import { SkeletonLines } from "@/ui/molecules/SkeletonLines";
import { ListSearchBar } from "@/ui/organisms/ListSearchBar";
import { ScreenLoadError } from "@/ui/organisms/ScreenLoadError";
import { useHideTabBar } from "@/ui/organisms/tab-bar/tab-bar-accessory";
import { SFProBody } from "@/ui/typography/SFProBody";
import { PlanFolio } from "../components/PlanFolio";
import { PlanSection } from "../components/PlanSection";
import { ProgressEmpty } from "../components/ProgressEmpty";
import { ProgressHero } from "../components/ProgressHero";
import { ProgressListPage } from "../components/ProgressListPage";
import { QuickCheckDayRow } from "../components/QuickCheckDayRow";
import { useQuickChecksList } from "../hooks/use-quick-checks-list";
import { QUICK_CHECKS_DESCRIPTION } from "../logic/quick-check-copy";

/**
 * Quick Check, from Progress: the Bible with every Quick Check marked on it,
 * then each plan begun — its heading held at the top while it's in view —
 * its days in order: a day taken opens its review, a day ready to take
 * starts from here, a day waiting says so. From ten Quick Checks, a search,
 * its field on the keyboard; while it's open the tab bar steps away.
 */
export function QuickChecksScreen() {
  const view = useQuickChecksList();
  useHideTabBar(view.searching);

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

  const note = view.loading ? (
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
  ) : view.noMatch ? (
    <SFProBody variant="reading" tone="textSupporting" testID="quick-checks-no-match">
      {`Nothing matches “${view.noMatch}”.`}
    </SFProBody>
  ) : undefined;

  return (
    <ProgressListPage
      testID="quick-checks-screen"
      title="Quick Check"
      onBack={view.back}
      {...(view.searchable &&
        !view.searching && {
          headerRight: (
            <HeaderIconButton
              testID="quick-checks-search-button"
              icon={Search}
              accessibilityLabel="Search your Quick Checks"
              onPress={view.openSearch}
            />
          ),
        })}
      {...(view.searching && {
        searchBar: (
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
      hero={
        <ProgressHero
          testID="quick-checks"
          description={QUICK_CHECKS_DESCRIPTION}
          marks={view.marks}
          caption={view.caption}
          accessibilityLabel={`Your Quick Checks across the Bible${view.caption ? `: ${view.caption}` : ""}`}
        />
      }
      {...(note !== undefined && { note })}
      sections={view.sections.map((section) => ({
        id: section.planId,
        heading: (
          <PlanFolio
            testID={`quick-checks-pinned-folio-${section.planId}`}
            title={section.title}
            thumbnailUrl={section.thumbnailUrl}
          />
        ),
        render: (pin) => (
          <PlanSection
            testID={`quick-checks-plan-${section.planId}`}
            title={section.title}
            thumbnailUrl={section.thumbnailUrl}
            onLayout={pin.onLayout}
            onHeadLayout={pin.onHeadLayout}
          >
            {section.rows.map((row) => (
              <QuickCheckDayRow
                key={row.dayNumber}
                testID={`quick-checks-day-${row.dayNumber}`}
                row={row}
                onOpen={() => view.openReview(section.planId, row.dayNumber)}
                onStart={() => view.start(section.planId, row.dayNumber)}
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
