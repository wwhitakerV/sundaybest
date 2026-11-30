import type { ApiPlanSummary } from "@/core/api/contracts";

export function getApiUserPlans(plans: readonly ApiPlanSummary[]): ApiPlanSummary[] {
  return [...plans]
    .filter((plan) => {
      if (plan.status === "archived") return false;
      if (plan.isSample) return plan.status === "active" || plan.status === "completed";
      return plan.status === "ready" || plan.status === "active" || plan.status === "completed";
    })
    .sort(byCreatedNewest);
}

export function getApiSamplePlan(plans: readonly ApiPlanSummary[]): ApiPlanSummary | null {
  return plans.find((plan) => plan.isSample && plan.status === "ready") ?? null;
}

/** Every ready-made plan of ours not yet started: the ones to try. */
export function getApiSamplePlans(plans: readonly ApiPlanSummary[]): ApiPlanSummary[] {
  return plans.filter((plan) => plan.isSample && plan.status === "ready");
}

/**
 * When a plan was last active: the later of when it was last opened on this
 * phone (`opened`, by plan) and its own last change — so a plan just made, or
 * just studied, counts as just active too.
 */
export function lastActiveAt(
  plan: ApiPlanSummary,
  opened: Readonly<Record<string, string>>,
): string {
  const at = opened[plan.id];
  return at !== undefined && at > plan.updatedAt ? at : plan.updatedAt;
}

/**
 * The plan under way that Home features: the one most recently opened, or
 * studied, on this phone — and of two at once, the one started last.
 */
export function getApiActivePlan(
  plans: readonly ApiPlanSummary[],
  opened: Readonly<Record<string, string>> = {},
): ApiPlanSummary | null {
  return (
    getApiUserPlans(plans)
      .filter((plan) => plan.status === "active")
      .sort(
        (a, b) =>
          lastActiveAt(b, opened).localeCompare(lastActiveAt(a, opened)) ||
          // Last active at the same moment: the one started last.
          compareNullableIsoDesc(a.startedAt, b.startedAt),
      )[0] ?? null
  );
}

export function getApiCompletedPlans(plans: readonly ApiPlanSummary[]): ApiPlanSummary[] {
  return getApiUserPlans(plans)
    .filter((plan) => plan.status === "completed")
    .sort((a, b) => compareNullableIsoDesc(a.completedAt, b.completedAt));
}

function byCreatedNewest(a: ApiPlanSummary, b: ApiPlanSummary): number {
  return b.createdAt.localeCompare(a.createdAt);
}

function compareNullableIsoDesc(a: string | null, b: string | null): number {
  return (b ?? "").localeCompare(a ?? "");
}
