import type { ApiPlanSummary } from "@/core/api/contracts";
import { usePlanQuery } from "@/core/api/plan-queries";
import { seriesLine } from "@/entities/sermon";
import { describeFolio, describeIssue } from "../logic/plan-library";
import { useOpenPlan } from "./use-open-plan";

/**
 * One plan on a library shelf: its artwork, title and series, its folio — its
 * church, its Scripture once its own page has arrived, and when it was
 * finished — its days while it's unfinished, and the plan, opened in Plans'
 * own stack: a finished one at Plan complete, over its overview.
 */
export function useLibraryPlan(plan: ApiPlanSummary) {
  const openPlan = useOpenPlan("plans");
  const detail = usePlanQuery(plan.id).data?.plan ?? null;
  const passage = detail ? describeIssue(detail).passage : null;
  return {
    title: plan.title,
    series: seriesLine(plan.sermon),
    thumbnailUrl: plan.sermon.thumbnailUrl,
    folio: describeFolio(plan, passage),
    days:
      plan.status === "completed"
        ? null
        : { total: plan.lengthDays, done: plan.progress.completedDays },
    // A finished plan opens at its finish, its overview put under it: closing it lands there.
    open: () => openPlan(plan.id, plan.status === "completed"),
  };
}
