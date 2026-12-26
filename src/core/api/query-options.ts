import type { SundayBestApi } from "./ApiProvider";
import { getPlanResponseSchema, getStudyDayResponseSchema } from "./contracts";
import { cachedServerQuery, offlineCacheKeys } from "./offline-cache";
import { apiQueryKeys } from "./query-keys";
import { isStudyDayCacheable } from "./study-cacheable";

/**
 * Kept for the whole session once fetched: what the launch warms
 * (`LaunchWarmup`) is never let go of just because no page shows it right now.
 * Still refreshed when stale, behind what's shown.
 */
export const SESSION_GC_TIME = Number.POSITIVE_INFINITY;

/**
 * How a plan and a study day are fetched, in one place: the screens' queries
 * and the prefetches that warm them must fetch alike, or a prefetched answer
 * would differ from what the screen asks for.
 */
export function planQueryOptions(api: SundayBestApi, planId: string) {
  return {
    queryKey: apiQueryKeys.plan(planId),
    gcTime: SESSION_GC_TIME,
    queryFn: () =>
      cachedServerQuery({
        cacheKey: offlineCacheKeys.plan(planId),
        resourceType: "plan",
        schema: getPlanResponseSchema,
        fetcher: () => api.plans.get(planId),
        serverUpdatedAt: (value) => value.plan.updatedAt,
      }),
  };
}

export function studyDayQueryOptions(api: SundayBestApi, planId: string, dayNumber: number) {
  return {
    queryKey: apiQueryKeys.studyDay(planId, dayNumber),
    queryFn: () =>
      cachedServerQuery({
        cacheKey: offlineCacheKeys.studyDay(planId, dayNumber),
        resourceType: "studyDay",
        schema: getStudyDayResponseSchema,
        fetcher: () => api.study.getDay(planId, dayNumber),
        cacheable: (value) => isStudyDayCacheable(value.day),
      }),
  };
}

/**
 * Progress's lists, as the screens and the launch's warm-up both ask for
 * them. In memory only, never on the device: some carry Scripture text that
 * some translations don't allow storing.
 */
export function weekQueryOptions(api: SundayBestApi, weekStart: string) {
  return {
    queryKey: apiQueryKeys.week(weekStart),
    queryFn: () => api.week.get(weekStart),
    gcTime: SESSION_GC_TIME,
  };
}

/** Others' searches and the sermons built most lately change slowly: fresh for ten minutes. */
const DISCOVER_FRESH_MS = 10 * 60 * 1000;

/** New Plan's landing (ADR 0061), read there and warmed at launch so Plus opens with it. */
export function discoverQueryOptions(api: SundayBestApi) {
  return {
    queryKey: apiQueryKeys.sermonDiscover,
    queryFn: () => api.sermons.discover(),
    staleTime: DISCOVER_FRESH_MS,
    gcTime: SESSION_GC_TIME,
  };
}

export function wordQueryOptions(api: SundayBestApi) {
  return { queryKey: apiQueryKeys.word, queryFn: () => api.word.get(), gcTime: SESSION_GC_TIME };
}

export function reflectionPromptsQueryOptions(api: SundayBestApi) {
  return {
    queryKey: apiQueryKeys.reflections,
    queryFn: () => api.reflections.get(),
    gcTime: SESSION_GC_TIME,
  };
}

export function quickChecksQueryOptions(api: SundayBestApi) {
  return {
    queryKey: apiQueryKeys.quickChecks,
    queryFn: () => api.quickChecks.get(),
    gcTime: SESSION_GC_TIME,
  };
}
