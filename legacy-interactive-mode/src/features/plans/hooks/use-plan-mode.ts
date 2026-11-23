import { useCallback } from "react";

import type { ApiPlanDetail } from "@/core/api/contracts";
import { usePlanModes, useSetPlanMode } from "@/core/storage/plan-mode-queries";
import type { PlanMode } from "@/core/storage/plan-modes";
import { selectionFeedback } from "@/core/haptics/haptics";
import { hasInteractive, planModeOf } from "../logic/plan-mode";

/**
 * A plan's mode — its interactive board or the Reader — as the reader left
 * it on this phone, its board by default; whether it has a board at all
 * (plans made before faculties don't); and picking the other.
 */
export function usePlanMode(plan: Pick<ApiPlanDetail, "id" | "days"> | null) {
  const modes = usePlanModes();
  const save = useSetPlanMode();
  const picked = plan ? modes[plan.id] : undefined;
  const mode: PlanMode = plan ? planModeOf(plan, picked) : "reader";
  const available = plan ? hasInteractive(plan) : false;
  const planId = plan?.id ?? null;
  const setMode = useCallback(
    (next: PlanMode) => {
      if (planId === null || next === mode) return;
      selectionFeedback();
      save(planId, next);
    },
    [mode, planId, save],
  );
  return { mode, available, setMode };
}
