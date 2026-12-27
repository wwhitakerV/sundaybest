// Cut from src/features/plans/logic/api-plan-collections.ts (2026-12-26): only Home's previews used it.
import type { ApiPlanSummary } from "@/core/api/contracts";

export function getApiSamplePlan(plans: readonly ApiPlanSummary[]): ApiPlanSummary | null {
  return plans.find((plan) => plan.isSample && plan.status === "ready") ?? null;
}

