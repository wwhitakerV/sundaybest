import type { ApiPlanDetail, ApiPlanSummary } from "@/core/api/contracts/plans";
import { describeRange } from "./week-view";

/** What Progress's plan feature shows: the plan's dates, title and church, how much is lit, and how far in. */
export type PlanFeatureView = {
  range: string | null;
  title: string;
  church: string | null;
  /** How much of the object's edge is lit red (0–1). */
  lit: number;
  explored: string;
};

/** A day's study steps (Reflect among them, though it's optional). */
const STEPS = ["read", "scripture", "reflect", "pray"] as const;

/**
 * The plan Progress features: the unfinished one opened last on this phone,
 * else the one most lately started, else the newest — never a sample or an
 * archived plan while there's another.
 */
export function pickFeaturePlan(
  plans: readonly ApiPlanSummary[],
  opened: Readonly<Record<string, string>>,
): ApiPlanSummary | null {
  const kept = plans.filter((plan) => plan.status !== "archived" && !plan.isSample);
  const pool = kept.length > 0 ? kept : plans;
  const unfinished = pool.filter((plan) => plan.status !== "completed");
  const candidates = unfinished.length > 0 ? unfinished : pool;
  const when = (plan: ApiPlanSummary) => opened[plan.id] ?? plan.startedAt ?? plan.createdAt;
  return [...candidates].sort((a, b) => when(b).localeCompare(when(a)))[0] ?? null;
}

/**
 * How much of the plan is done, as the share of the object's edge lit:
 * each day an equal part, and within a day, each of its steps (its Quick
 * Check too, where it has one) an equal part of that — so the light moves on
 * with every step, and a whole day is always exactly its share.
 */
function litShare(plan: ApiPlanDetail): number {
  if (plan.days.length === 0) return 0;
  const days = plan.days.map((day) => {
    const done = new Set<string>(day.progress.completedSteps);
    const steps = STEPS.map((step) => done.has(step));
    if (day.quickCheck) steps.push(day.quickCheck.status === "completed");
    return steps.filter(Boolean).length / steps.length;
  });
  return days.reduce((sum, share) => sum + share, 0) / plan.days.length;
}

/** The plan's dates, from its first day's to its last's — none until it's scheduled. */
function planRange(plan: ApiPlanDetail): string | null {
  const dates = plan.days
    .map((day) => day.progress.scheduledOn)
    .filter((date): date is string => date !== null)
    .sort();
  const first = dates[0];
  const last = dates.at(-1);
  return first && last ? describeRange(first, last).toUpperCase() : null;
}

/** Progress's plan feature, from the plan: what it says, and how much of it is lit. */
export function describePlanFeature(plan: ApiPlanDetail): PlanFeatureView {
  const days = plan.days;
  const explored = plan.days.filter((day) => day.progress.completedSteps.length > 0).length;
  return {
    range: planRange(plan),
    title: plan.title,
    church: plan.sermon.church ? plan.sermon.church.toUpperCase() : null,
    lit: litShare(plan),
    explored: `${explored} of ${days.length} ${days.length === 1 ? "day" : "days"} explored`,
  };
}
