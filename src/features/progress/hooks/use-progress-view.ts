import { useMemo } from "react";

import { usePlanQuery, usePlansQuery } from "@/core/api/plan-queries";
import { usePlansOpened } from "@/core/storage/plan-opened-queries";
import { describePlanFeature, pickFeaturePlan } from "../logic/plan-feature";
import { useWeekView } from "./use-week-view";

/**
 * Progress's view model: its plan, featured — the one opened last
 * (`pickFeaturePlan`), its days as ribbons (`describePlanFeature`) — and the
 * reader's all-time rows under it.
 */
export function useProgressView() {
  const week = useWeekView();
  const plansQuery = usePlansQuery();
  const opened = usePlansOpened();
  const featured = pickFeaturePlan(plansQuery.data?.plans ?? [], opened);
  const planQuery = usePlanQuery(featured?.id ?? "");
  const plan = planQuery.data?.plan ?? null;
  const feature = useMemo(() => (plan ? describePlanFeature(plan) : null), [plan]);

  return {
    loading: week.loading || plansQuery.isPending || (featured !== null && planQuery.isPending),
    error: week.error,
    retry: week.retry,
    feature,
    // Week in Review is to come: until it's built, the way into the week goes nowhere.
    explore: () => undefined,
    rows: week.rows,
  } as const;
}
