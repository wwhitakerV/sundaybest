import { useEffect } from "react";
import { AppState } from "react-native";
import { useQueryClient, type QueryClient } from "@tanstack/react-query";

import { useSundayBestApi, type SundayBestApi } from "@/core/api/ApiProvider";
import type { ApiPlanDetail } from "@/core/api/contracts/plans";
import { planPromptIds } from "@/core/api/plan-prompt-ids";
import { usePlansQuery } from "@/core/api/plan-queries";
import {
  planQueryOptions,
  quickChecksQueryOptions,
  reflectionPromptsQueryOptions,
  weekQueryOptions,
  wordQueryOptions,
} from "@/core/api/query-options";
import { useCurrentUserQuery } from "@/core/api/reader-queries";
import { useToday } from "@/core/store";
import { planetsSeenQueryOptions } from "@/core/storage/planet-seen-queries";
import { plansOpenedQueryOptions } from "@/core/storage/plan-opened-queries";
import {
  reflectionAnswerCountQueryOptions,
  reflectionAnswersQueryOptions,
} from "@/core/storage/reflection-answer-queries";
import { getWeekStartSunday } from "@/utils/dates/getWeekStartSunday";

type Warming = {
  client: QueryClient;
  api: SundayBestApi;
  userId: string;
  planIds: readonly string[];
  weekStart: string;
};

/**
 * Everything the main pages and a plan's pages read, fetched before they're
 * opened (ADR 0058): each plan's details, and from them the phone's answers
 * for it and their count; Progress's week, The Word, reflections and Quick
 * Checks; the remembered planets and plans opened. `prefetchQuery` fetches
 * only what isn't fresh, and never throws: a failure is the page's to show.
 */
async function warm({ client, api, userId, planIds, weekStart }: Warming): Promise<void> {
  const lists = [
    client.prefetchQuery(weekQueryOptions(api, weekStart)),
    client.prefetchQuery(wordQueryOptions(api)),
    client.prefetchQuery(reflectionPromptsQueryOptions(api)),
    client.prefetchQuery(quickChecksQueryOptions(api)),
    client.prefetchQuery(planetsSeenQueryOptions(userId)),
    client.prefetchQuery(plansOpenedQueryOptions(userId)),
  ];
  const plans = planIds.map(async (planId) => {
    const options = planQueryOptions(api, planId);
    await client.prefetchQuery(options);
    const plan = client.getQueryData<{ plan: ApiPlanDetail }>(options.queryKey)?.plan;
    if (!plan) return;
    const ids = planPromptIds(plan);
    await Promise.all([
      client.prefetchQuery(reflectionAnswersQueryOptions(userId, ids)),
      client.prefetchQuery(reflectionAnswerCountQueryOptions(userId, ids)),
    ]);
  });
  await Promise.all([...lists, ...plans]);
}

/** The launch's warm-up, drawing nothing, mounted once among the app's providers. */
export function LaunchWarmup() {
  useLaunchWarmup();
  return null;
}

/**
 * Warms the cache once the reader and their plans are known — while the
 * launch intro plays, never holding its reveal — and again whenever the app
 * comes back to the front, so no main page or plan page waits as it opens.
 */
export function useLaunchWarmup(): void {
  const client = useQueryClient();
  const api = useSundayBestApi();
  const userId = useCurrentUserQuery().data?.user.id ?? null;
  const plans = usePlansQuery().data?.plans;
  const weekStart = getWeekStartSunday(useToday());
  // The plans by id, as one value: warmed again only when the list itself changes.
  const planKey = plans?.map(({ id }) => id).join(",") ?? null;

  useEffect(() => {
    if (userId === null || planKey === null) return;
    const warming = {
      client,
      api,
      userId,
      planIds: planKey === "" ? [] : planKey.split(","),
      weekStart,
    };
    void warm(warming);
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") void warm(warming);
    });
    return () => subscription.remove();
  }, [client, api, userId, planKey, weekStart]);
}
