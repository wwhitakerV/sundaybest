import type { ApiPlanDetail, ApiPlanSummary } from "@/core/api/contracts/plans";

/** What Progress's plan feature says: the plan's title and church, and how far in ("3 OF 7 DAYS", "FINISHED"), opposite the church. */
export type PlanFeatureView = {
  title: string;
  church: string | null;
  explored: string;
};

/** A plan on Progress's shelf: its artwork and title, small. */
export type ShelfPlan = { id: string; title: string; artwork: string | null };

/**
 * The plans on Progress's shelf, in order: the unfinished ones, the one
 * opened last on this phone first (else the one most lately started, else
 * the newest), then the finished ones the same way — never a sample or an
 * archived plan while there's another. The first is the one featured until
 * another is picked.
 */
export function shelfPlans(
  plans: readonly ApiPlanSummary[],
  opened: Readonly<Record<string, string>>,
): ApiPlanSummary[] {
  const kept = plans.filter((plan) => plan.status !== "archived" && !plan.isSample);
  const pool = kept.length > 0 ? kept : [...plans];
  const when = (plan: ApiPlanSummary) => opened[plan.id] ?? plan.startedAt ?? plan.createdAt;
  const byRecent = (a: ApiPlanSummary, b: ApiPlanSummary) => when(b).localeCompare(when(a));
  const unfinished = pool.filter((plan) => plan.status !== "completed").sort(byRecent);
  const finished = pool.filter((plan) => plan.status === "completed").sort(byRecent);
  return [...unfinished, ...finished];
}

/** A plan as the shelf shows it. */
export function toShelfPlan(plan: ApiPlanSummary): ShelfPlan {
  return { id: plan.id, title: plan.title, artwork: plan.sermon.thumbnailUrl };
}

/** Progress's plan feature, from the plan: what it says. */
export function describePlanFeature(plan: ApiPlanDetail): PlanFeatureView {
  const days = plan.days;
  const explored = plan.days.filter((day) => day.progress.completedSteps.length > 0).length;
  return {
    title: plan.title,
    church: plan.sermon.church ? plan.sermon.church.toUpperCase() : null,
    explored:
      plan.status === "completed"
        ? "FINISHED"
        : `${explored} OF ${days.length} ${days.length === 1 ? "DAY" : "DAYS"}`,
  };
}
