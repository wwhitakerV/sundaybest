import { useLocalSearchParams, useRouter } from "expo-router";

import { usePlansQuery } from "@/core/api/plan-queries";
import { useWordQuery } from "@/core/api/reader-queries";
import {
  STUDY_TRANSLATION_HREF,
  parsePlanParams,
  parseWordBookParams,
  studyHref,
} from "@/entities/plan";
import { tabPageHref, toAppTab } from "@/entities/tabs";
import { useFocusedTab } from "@/hooks/use-focused-tab";
import { onlyPlan } from "../logic/only-plan";
import { EARLIER_PLAN, buildBookGroups } from "../logic/word-book";

/**
 * A book's passages, from The Word: each whole, in chapter order, with the
 * plan and day it was read in — a quiet way back to that day's study. Over
 * Plan complete, only that plan's.
 */
export function useWordBook() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const asked = parseWordBookParams(params);
  const planId = parsePlanParams(params)?.planId ?? null;
  const query = useWordQuery();
  const focusedTab = useFocusedTab();
  const plansQuery = usePlansQuery();
  const plans = (plansQuery.data?.plans ?? []).map((plan) => ({
    id: plan.id,
    title: plan.title,
    thumbnailUrl: plan.sermon.thumbnailUrl,
  }));
  const groups = asked
    ? buildBookGroups(onlyPlan(query.data?.passages ?? [], planId), asked.book, plans)
    : [];

  return {
    loading: query.isPending,
    error: query.data === undefined ? query.error : null,
    retry: () => void query.refetch(),
    /** Asked for a book that isn't one, or one with nothing read. */
    missing: asked === null || (query.isSuccess && groups.length === 0),
    title: asked?.book ?? "The Word",
    /** Each plan the book was read in, with its passages; an earlier plan without its artwork. */
    groups: groups.map((group) => ({ ...group, bare: group.title === EARLIER_PLAN })),
    openDay: (passagePlanId: string, dayNumber: number) =>
      router.push(studyHref(passagePlanId, dayNumber)),
    /** The translation the passages are in, for the header's pill — none until it's known. */
    translation: query.data?.translation ?? null,
    /** Bible translation, opened where the reader is: in the study over Plan complete, else in the tab. */
    openTranslation: () =>
      router.push(
        planId === null
          ? tabPageHref(toAppTab(focusedTab(), "progress"), "bible-translation")
          : STUDY_TRANSLATION_HREF,
      ),
    back: () => router.back(),
  } as const;
}
