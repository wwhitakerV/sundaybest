import type { ApiPlanSearchResult, ApiPlanSummary } from "@/core/api/contracts";
import { normalizeSearch } from "@/utils/search/normalizeSearch";
import { splitMatches, type MatchPart } from "@/utils/search/splitMatches";
import { describeApiLibraryPlan } from "./api-plan-wording";

/** How long the words must hold still before they're searched. */
export const PLAN_SEARCH_DEBOUNCE_MS = 250;

/** From this many plans, Plans offers search: one plan has nothing to find. */
export const PLANS_SEARCH_AT = 2;

/** Where a search stands: nothing typed, out, answered (with rows or none), or failed. */
export type PlanSearchStatus = "idle" | "searching" | "ready" | "empty" | "error";

/**
 * The rows of an earlier answer that still match the words typed since — by
 * their title or where they matched — so they stay put while the new search
 * is out, and only the ones that no longer match leave.
 */
export function keepStillMatching(
  results: readonly ApiPlanSearchResult[],
  words: string,
): readonly ApiPlanSearchResult[] {
  const needle = normalizeSearch(words);
  return results.filter(
    ({ plan, matched }) =>
      normalizeSearch(plan.title).includes(needle) || normalizeSearch(matched).includes(needle),
  );
}

/**
 * A result's second line: why it matched — its church when the title did, or
 * else where the words were found (the church, a passage, a day's heading),
 * the words marked — then where the plan stands ("Day 2 of 7", "Done",
 * "Not started"), so two plans of one title can be told apart.
 */
export function describeResultDetail(
  plan: ApiPlanSummary,
  matched: string,
  words: string,
): MatchPart[] {
  const look = describeApiLibraryPlan(plan);
  const standing = plan.status === "active" ? look.detail : look.status;
  const titleMatched = normalizeSearch(plan.title).includes(normalizeSearch(words));
  const source = titleMatched ? plan.sermon.church : matched;
  return source
    ? [...splitMatches(source, words), { text: ` · ${standing}`, match: false }]
    : [{ text: standing, match: false }];
}

/** What the search says when nothing matches the words. */
export function describeNoMatch(words: string): string {
  return `Nothing in your plans matches “${words.trim()}”.`;
}
