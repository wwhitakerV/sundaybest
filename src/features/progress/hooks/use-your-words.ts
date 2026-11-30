import { useLocalSearchParams, useRouter } from "expo-router";

import { useReflectionPromptsQuery } from "@/core/api/reader-queries";
import { selectionFeedback } from "@/core/haptics/haptics";
import { useReflectionEntries, useReflectionLines } from "@/core/storage/reflection-answer-queries";
import { useEarnedSearch } from "@/core/storage/search-shown-queries";
import { useToday } from "@/core/store";
import { parsePlanParams, reflectionHref } from "@/entities/plan";
import { useListSearch } from "@/hooks/use-list-search";
import { onlyPlan } from "../logic/only-plan";
import {
  REFLECTIONS_SEARCH_AT,
  WORDS_EMPTY,
  buildReflections,
  searchReflections,
} from "../logic/reflections";
import {
  buildReflectionSections,
  describeWordsCaption,
  reflectionMarks,
} from "../logic/your-words";

/**
 * Your words: the Bible marked in red where the reader has written, then
 * what's written — on this phone only — under each plan, by day. A row opens
 * its reflection. From two, a search, its field on the keyboard. Opened over
 * Plan complete, only that plan, and its reflections open there.
 */
export function useYourWords() {
  const router = useRouter();
  const today = useToday();
  const planId = parsePlanParams(useLocalSearchParams())?.planId ?? null;
  const prompts = useReflectionPromptsQuery();
  const entries = useReflectionEntries();
  const { lines } = useReflectionLines();
  const search = useListSearch({ onOpen: selectionFeedback });

  const reflections = buildReflections(
    onlyPlan(prompts.data?.prompts ?? [], planId),
    entries.data ?? [],
    lines,
  );
  const found = searchReflections(reflections, search.query);
  const searchable = useEarnedSearch("reflections", reflections.length, REFLECTIONS_SEARCH_AT);
  const searched = search.query.trim();
  const loading = prompts.isPending || entries.isPending;

  return {
    loading,
    error: prompts.data === undefined ? prompts.error : null,
    retry: () => void prompts.refetch(),
    empty: !loading && reflections.length === 0 ? WORDS_EMPTY : null,
    /** The Bible, in red where something's been written. */
    marks: reflectionMarks(reflections),
    /** "14 REFLECTIONS · ON THIS PHONE" — none before any. */
    caption: describeWordsCaption(reflections.length),
    sections: buildReflectionSections(found, today),
    noMatch: searched.length > 0 && found.length === 0 ? searched : null,
    searchable,
    searching: search.searching,
    search: search.words,
    setSearch: search.setWords,
    openSearch: search.open,
    leaveSearch: search.leave,
    closeSearch: search.close,
    /** A reflection, opened where the list is. */
    open: (id: string) => router.push(reflectionHref(id, planId)),
    back: () => router.back(),
  } as const;
}
