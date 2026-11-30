import { useLocalSearchParams, useRouter } from "expo-router";

import { usePlanDetailsQueries, usePlansQuery } from "@/core/api/plan-queries";
import { useQuickChecksQuery } from "@/core/api/reader-queries";
import { selectionFeedback, tapFeedback } from "@/core/haptics/haptics";
import { useEarnedSearch } from "@/core/storage/search-shown-queries";
import { useToday } from "@/core/store";
import { parsePlanParams, quickCheckHref, quickCheckReviewHref } from "@/entities/plan";
import { useListSearch } from "@/hooks/use-list-search";
import {
  buildQuickCheckList,
  describeColophon,
  isListed,
  quickCheckMarks,
  searchQuickCheckList,
} from "../logic/quick-check-list";
import { QUICK_CHECKS_SEARCH_AT, QUICK_CHECKS_EMPTY } from "../logic/quick-check-copy";

/**
 * Progress's Quick Check list: the Bible with every Quick Check's questions
 * marked on it, then each plan begun with its days in order — taken (opening
 * its review), ready to take (started from here), or waiting. Opened over
 * Plan complete, only that plan, and its reviews open there.
 */
export function useQuickChecksList() {
  const router = useRouter();
  const onlyPlanId = parsePlanParams(useLocalSearchParams())?.planId ?? null;
  const today = useToday();
  const query = useQuickChecksQuery();
  const plansQuery = usePlansQuery();
  const listed = (plansQuery.data?.plans ?? []).filter((plan) => isListed(plan, onlyPlanId));
  const details = usePlanDetailsQueries(listed.map((plan) => plan.id));
  const search = useListSearch({ onOpen: selectionFeedback });

  const recalled = (query.data?.quickChecks ?? []).filter(
    (quickCheck) => onlyPlanId === null || quickCheck.planId === onlyPlanId,
  );
  const sections = buildQuickCheckList(details.plans, recalled, onlyPlanId, today);
  const found = searchQuickCheckList(sections, search.query);
  const searchable = useEarnedSearch("quick-checks", recalled.length, QUICK_CHECKS_SEARCH_AT);
  const searched = search.query.trim();
  const loading = query.isPending || plansQuery.isPending || details.pending;

  return {
    loading,
    error:
      (query.data === undefined ? query.error : null) ??
      (plansQuery.data === undefined ? plansQuery.error : null) ??
      details.error,
    retry: () => {
      void query.refetch();
      void plansQuery.refetch();
    },
    empty: !loading && sections.length === 0 ? QUICK_CHECKS_EMPTY : null,
    /** The Bible, each book marked with what was correct and missed there. */
    marks: quickCheckMarks(recalled),
    /** "31 OF 40 CORRECT · 4 QUICK CHECKS" — none before any. */
    caption: describeColophon(recalled),
    sections: found,
    /** Searched and nothing found: says so, with what was searched. */
    noMatch: searched.length > 0 && found.length === 0 ? searched : null,
    searchable,
    searching: search.searching,
    search: search.words,
    setSearch: search.setWords,
    openSearch: search.open,
    leaveSearch: search.leave,
    closeSearch: search.close,
    /** A day taken: its review, where the list is. */
    openReview: (planId: string, dayNumber: number) =>
      router.push(quickCheckReviewHref(planId, dayNumber, onlyPlanId !== null)),
    /** A day ready to take, or under way: its Quick Check, sliding up. */
    start: (planId: string, dayNumber: number) => {
      tapFeedback();
      router.push(quickCheckHref(planId, dayNumber));
    },
    back: () => router.back(),
  } as const;
}
