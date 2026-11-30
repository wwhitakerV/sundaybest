import type { ApiPlanDetail } from "./contracts/plans";

/**
 * Every reflection question in a plan, day by day, in order: how the phone's
 * answers for a whole plan are asked for, so a page reading them and the
 * launch's warm-up (`LaunchWarmup`) share one cache entry.
 */
export function planPromptIds(plan: ApiPlanDetail): string[] {
  return plan.days.flatMap((day) => day.reflectionPrompts.map(({ id }) => id));
}
