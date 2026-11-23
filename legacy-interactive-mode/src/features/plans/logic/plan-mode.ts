import type { ApiPlanDetail } from "@/core/api/contracts";
import type { PlanMode } from "@/core/storage/plan-modes";

/** Whether a plan has an interactive board: its days carry faculties (plans made before them don't). */
export function hasInteractive(plan: Pick<ApiPlanDetail, "days">): boolean {
  return plan.days.some((day) => day.journey !== null);
}

/**
 * The mode a plan opens in: the Reader when it has no board; otherwise the
 * mode the reader picked, or its board when they haven't picked one.
 */
export function planModeOf(
  plan: Pick<ApiPlanDetail, "days">,
  picked: PlanMode | undefined,
): PlanMode {
  if (!hasInteractive(plan)) return "reader";
  return picked ?? "interactive";
}
